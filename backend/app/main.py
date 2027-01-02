
from datetime import datetime, timezone
from hashlib import sha256
from uuid import UUID

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.core.dependencies import get_db, require_hr_user
from backend.app.core.security import create_access_token, verify_password
from backend.app.models import Candidate, Job, Screening, ScreeningResult, User
from src.resume_agent.analysis.jd_analysis_service import (
    analyze_job_description_with_fallback,
)
from src.resume_agent.schemas import JobDescriptionAnalysis
from src.resume_agent.services.resume_processing_service import process_resume_file

from backend.app.schemas import (
    HealthResponse,
    JobCreate,
    JobCreatedResponse,
    JobResponse,
    DashboardSummaryResponse,
    LoginRequest,
    ResumeUploadResponse,
    ScreeningResultsResponse,
    ScreeningStatusResponse,
    TokenResponse,
    UserResponse,
)


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for the Aurelia AI Resume Screening Agent",
    version="1.0.0",
    debug=settings.DEBUG,
)

cors_origins = [
    origin.strip()
    for origin in settings.CORS_ORIGINS.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get(
    f"{settings.API_V1_PREFIX}/health",
    response_model=HealthResponse,
)
def health_check() -> HealthResponse:
    return HealthResponse(
        status="ok",
        application=settings.APP_NAME,
    )


@app.post(
    f"{settings.API_V1_PREFIX}/auth/login",
    response_model=TokenResponse,
)
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    user = db.scalar(
        select(User).where(User.email == str(login_data.email).strip().lower())
    )

    if (
        user is None
        or not user.is_active
        or user.role.lower() != "hr"
        or not verify_password(login_data.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user.id)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserResponse.model_validate(user),
    )


@app.get(
    f"{settings.API_V1_PREFIX}/auth/me",
    response_model=UserResponse,
)
def get_me(
    current_user: User = Depends(require_hr_user),
) -> User:
    return current_user


@app.post(
    f"{settings.API_V1_PREFIX}/jobs",
    response_model=JobCreatedResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr_user),
) -> JobCreatedResponse:

    # Analyze the job description using the selected engine.
    outcome = analyze_job_description_with_fallback(
        job_data.description,
        job_data.analysis_engine,
    )

    analysis_data = outcome.analysis.model_dump(mode="json")

    # Always use the title entered by HR.
    analysis_data["job_title"] = job_data.title.strip()

    # Read structured requirements supplied by HR.
    provided = job_data.requirements or {}

    def as_text_list(value):
        """Convert supported requirement values into clean text lists."""
        if value is None:
            return []

        if isinstance(value, str):
            return [value.strip()] if value.strip() else []

        if isinstance(value, (list, tuple)):
            items = []

            for item in value:
                if isinstance(item, str) and item.strip():
                    items.append(item.strip())

                elif isinstance(item, dict):
                    skill_name = item.get("skill_name")

                    if isinstance(skill_name, str) and skill_name.strip():
                        items.append(skill_name.strip())

            return items

        return []

    def merge_skills(existing, supplied, required):
        """Merge skills without case-insensitive duplicates."""
        merged = list(existing or [])

        known = {
            str(item.get("skill_name", "")).strip().casefold()
            for item in merged
            if isinstance(item, dict)
        }

        for skill in supplied:
            if isinstance(skill, dict):
                skill = skill.get("skill_name", "")

            if not isinstance(skill, str):
                continue

            skill = skill.strip()
            key = skill.casefold()

            if key and key not in known:
                merged.append({
                    "skill_name": skill,
                    "required": required,
                    "importance": "High" if required else "Medium",
                })
                known.add(key)

        return merged

    def merge_text_fields(existing, supplied):
        """Merge text requirements while preserving order."""
        merged = as_text_list(existing)
        known = {item.casefold() for item in merged}

        for item in as_text_list(supplied):
            key = item.casefold()

            if key not in known:
                merged.append(item)
                known.add(key)

        return merged

    # Merge HR-required skills from both supported field names.
    supplied_required_skills = (
        as_text_list(provided.get("technical_skills"))
        + as_text_list(provided.get("required_skills"))
    )

    analysis_data["required_skills"] = merge_skills(
        analysis_data.get("required_skills"),
        supplied_required_skills,
        True,
    )

    analysis_data["preferred_skills"] = merge_skills(
        analysis_data.get("preferred_skills"),
        as_text_list(provided.get("preferred_skills")),
        False,
    )

    # Merge education, responsibilities and qualifications.
    analysis_data["education_requirements"] = merge_text_fields(
        analysis_data.get("education_requirements"),
        provided.get("education_requirements"),
    )

    analysis_data["responsibilities"] = merge_text_fields(
        analysis_data.get("responsibilities"),
        provided.get("responsibilities"),
    )

    supplied_qualifications = (
        as_text_list(provided.get("qualifications"))
        + as_text_list(provided.get("experience"))
    )

    analysis_data["qualifications"] = merge_text_fields(
        analysis_data.get("qualifications"),
        supplied_qualifications,
    )

    # Explicit HR experience values take precedence over analyzer estimates.
    if job_data.minimum_experience_years is not None:
        analysis_data["minimum_experience_years"] = (
            job_data.minimum_experience_years
        )

    if job_data.maximum_experience_years is not None:
        analysis_data["maximum_experience_years"] = (
            job_data.maximum_experience_years
        )

    # Validate the final analysis before saving it.
    analysis_data = JobDescriptionAnalysis.model_validate(
        analysis_data
    ).model_dump(mode="json")

    # Preserve analyzer metadata.
    gemini_result = outcome.gemini_result

    analysis_warnings = (
        gemini_result.warnings
        if gemini_result is not None
        else []
    )

    uncertain_requirements = (
        [
            item.model_dump(mode="json")
            for item in gemini_result.uncertain_requirements
        ]
        if gemini_result is not None
        else []
    )

    model_name = (
        gemini_result.model_name
        if gemini_result is not None
        else ""
    )

    # Create the job using the corrected analysis.
    job = Job(
        created_by_user_id=current_user.id,
        title=job_data.title.strip(),
        description=job_data.description,
        requirements={
            "analysis": analysis_data,
            "provided_requirements": provided,
        },
        minimum_experience_years=analysis_data[
            "minimum_experience_years"
        ],
        maximum_experience_years=analysis_data[
            "maximum_experience_years"
        ],
    )

    # Create the screening with exactly the same corrected analysis.
    screening = Screening(
        job=job,
        status="QUEUED",
        job_analysis={
            "analysis": analysis_data,
            "method": outcome.method,
            "warning": outcome.warning,
            "warnings": analysis_warnings,
            "uncertain_requirements": uncertain_requirements,
            "model_name": model_name,
        },
    )

    # Save the job and screening in one transaction.
    try:
        db.add(job)
        db.add(screening)
        db.commit()
        db.refresh(job)
        db.refresh(screening)

    except Exception:
        db.rollback()
        raise

    return JobCreatedResponse(
        job=JobResponse.model_validate(job),
        screening_id=screening.id,
        analysis_method=outcome.method,
        analysis_warning=outcome.warning,
        analysis_warnings=analysis_warnings,
        uncertain_requirements=uncertain_requirements,
        model_name=model_name,
    )


@app.get(
    f"{settings.API_V1_PREFIX}/jobs",
    response_model=list[JobResponse],
)
def list_jobs(
    db: Session = Depends(get_db),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_hr_user),
) -> list[JobResponse]:
    statement = (
        select(Job)
        .where(Job.created_by_user_id == current_user.id)
        .order_by(Job.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    jobs = list(db.scalars(statement).all())
    if not jobs:
        return []

    job_ids = [job.id for job in jobs]
    screening_rows = db.execute(
        select(Screening.job_id, Screening.id)
        .where(Screening.job_id.in_(job_ids))
        .order_by(Screening.created_at.desc())
    ).all()
    latest_screening_by_job = {}
    for job_id, screening_id in screening_rows:
        if job_id not in latest_screening_by_job:
            latest_screening_by_job[job_id] = screening_id

    return [
        JobResponse(
            id=job.id,
            title=job.title,
            description=job.description,
            requirements=job.requirements,
            minimum_experience_years=job.minimum_experience_years,
            maximum_experience_years=job.maximum_experience_years,
            created_at=job.created_at,
            screening_id=latest_screening_by_job.get(job.id),
        )
        for job in jobs
    ]


@app.get(
    f"{settings.API_V1_PREFIX}/dashboard/summary",
    response_model=DashboardSummaryResponse,
)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr_user),
) -> DashboardSummaryResponse:
    from sqlalchemy import func

    active_jobs = db.scalar(
        select(func.count(Job.id)).where(Job.created_by_user_id == current_user.id)
    ) or 0
    total_screenings = db.scalar(
        select(func.count(Screening.id))
        .join(Job, Screening.job_id == Job.id)
        .where(Job.created_by_user_id == current_user.id)
    ) or 0
    total_resumes_received = db.scalar(
        select(func.coalesce(func.sum(Screening.total_files), 0))
        .join(Job, Screening.job_id == Job.id)
        .where(Job.created_by_user_id == current_user.id)
    ) or 0
    awaiting_review = db.scalar(
        select(func.count(ScreeningResult.id))
        .join(Screening, ScreeningResult.screening_id == Screening.id)
        .join(Job, Screening.job_id == Job.id)
        .where(
            Job.created_by_user_id == current_user.id,
            ScreeningResult.human_review_required.is_(True),
        )
    ) or 0

    return DashboardSummaryResponse(
        active_jobs=int(active_jobs),
        total_screenings=int(total_screenings),
        total_resumes_received=int(total_resumes_received),
        awaiting_review=int(awaiting_review),
    )


MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024
MAX_RESUME_FILES_PER_REQUEST = 20


@app.post(
    f"{settings.API_V1_PREFIX}/screenings/{{screening_id}}/resumes",
    status_code=status.HTTP_200_OK,
    response_model=ResumeUploadResponse,
)
async def upload_screening_resumes(
    screening_id: UUID,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr_user),
):
    """Evaluate uploaded resumes and persist privacy-safe results and progress."""

    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload at least one resume.",
        )

    if len(files) > MAX_RESUME_FILES_PER_REQUEST:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="A maximum of 20 resumes can be uploaded per request.",
        )

    screening = db.get(Screening, screening_id)

    if (
        screening is None
        or screening.job.created_by_user_id != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Screening not found.",
        )

    if screening.status == "PROCESSING":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This screening is already processing an upload.",
        )

    analysis_data = (
        screening.job_analysis.get("analysis")
        if screening.job_analysis
        else None
    )

    if not analysis_data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This screening does not have a valid job analysis.",
        )

    try:
        job_analysis = JobDescriptionAnalysis.model_validate(analysis_data)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The saved job analysis is invalid. Recreate the screening.",
        )

    existing_references = set(
        db.scalars(
            select(ScreeningResult.candidate_reference).where(
                ScreeningResult.screening_id == screening.id
            )
        ).all()
    )

    next_number = 1

    while f"CAND-{next_number:03d}" in existing_references:
        next_number += 1

    try:
        lock_result = db.execute(
            update(Screening)
            .where(
                Screening.id == screening_id,
                Screening.status != "PROCESSING",
            )
            .values(
                total_files=Screening.total_files + len(files),
                status="PROCESSING",
                started_at=func.coalesce(
                    Screening.started_at,
                    datetime.now(timezone.utc),
                ),
                completed_at=None,
            )
        )

        if lock_result.rowcount != 1:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This screening is already processing an upload.",
            )

        db.commit()

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not start screening.",
        )

    results = []
    successful_count = 0
    failed_count = 0
    seen_hashes = set()

    def mark_screening_failed_after_rollback():
        db.rollback()
        failed_screening = db.get(Screening, screening_id)

        if failed_screening is not None:
            failed_screening.status = "FAILED"
            failed_screening.completed_at = datetime.now(timezone.utc)

            try:
                db.commit()
            except Exception:
                db.rollback()

    def persist_file_failure():
        try:
            db.execute(
                update(Screening)
                .where(Screening.id == screening_id)
                .values(
                    processed_files=Screening.processed_files + 1,
                    failed_files=Screening.failed_files + 1,
                )
            )
            db.commit()
        except Exception:
            mark_screening_failed_after_rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not save file-processing progress.",
            )

    for uploaded_file in files:
        candidate_reference = f"CAND-{next_number:03d}"
        next_number += 1

        original_name = uploaded_file.filename or "resume"
        extension = (
            original_name.rsplit(".", 1)[-1].lower()
            if "." in original_name
            else ""
        )

        def failed_result(message):
            return {
                "candidate_reference": candidate_reference,
                "file_name": candidate_reference,
                "status": f"Failed: {message}",
                "overall_score": None,
                "human_review_required": True,
                "security_flags": [],
            }

        failure_message = None
        response_result = None
        file_hash = None

        if extension not in {"pdf", "docx"}:
            failure_message = "Only PDF and DOCX files are supported."
        else:
            try:
                file_bytes = await uploaded_file.read(
                    MAX_RESUME_FILE_SIZE + 1
                )

                if not file_bytes:
                    failure_message = "The uploaded file is empty."

                elif len(file_bytes) > MAX_RESUME_FILE_SIZE:
                    failure_message = "The file exceeds the 10 MB limit."

                else:
                    file_hash = sha256(file_bytes).hexdigest()

                    duplicate = db.scalar(
                        select(Candidate.id)
                        .join(
                            ScreeningResult,
                            ScreeningResult.candidate_id == Candidate.id,
                        )
                        .where(
                            ScreeningResult.screening_id == screening_id,
                            Candidate.file_sha256 == file_hash,
                        )
                        .limit(1)
                    )

                    if duplicate is not None or file_hash in seen_hashes:
                        failure_message = "This resume was already uploaded."

                    else:
                        safe_filename = (
                            f"{candidate_reference}.{extension}"
                        )

                        processed = process_resume_file(
                            file_name=safe_filename,
                            file_bytes=file_bytes,
                            candidate_id=candidate_reference,
                            job_analysis=job_analysis,
                        )

                        report = processed["report"]
                        score = report["score"]

                        score_values = {
                            "technical_skills_score": float(
                                score["technical_skills_score"]
                            ),
                            "relevant_experience_score": float(
                                score["relevant_experience_score"]
                            ),
                            "project_experience_score": float(
                                score["project_experience_score"]
                            ),
                            "role_alignment_score": float(
                                score["role_alignment_score"]
                            ),
                            "certifications_score": float(
                                score["certifications_score"]
                            ),
                            "overall_score": float(
                                score["overall_score"]
                            ),
                        }

                        if any(
                            not 0 <= value <= 100
                            for value in score_values.values()
                        ):
                            raise ValueError(
                                "Invalid score returned by evaluator."
                            )

                        raw_evaluation = report.get("evaluation", {})
                        safe_evaluation = {}

                        for branch_key, branch in raw_evaluation.items():
                            if not isinstance(branch, dict):
                                continue

                            safe_items = []

                            for item in branch.get("evidence_items", []):
                                if not isinstance(item, dict):
                                    continue

                                safe_items.append({
                                    "requirement": item.get(
                                        "requirement", ""
                                    ),
                                    "status": item.get("status", ""),
                                    "evidence_depth": item.get(
                                        "evidence_depth"
                                    ),
                                })

                            safe_evaluation[branch_key] = {
                                "branch_name": branch.get(
                                    "branch_name", ""
                                ),
                                "evidence_items": safe_items,
                            }

                        raw_processing_warnings = processed.get(
                            "processing_warnings", []
                        )
                        safe_processing_warnings = [
                            warning.strip()[:500]
                            for warning in raw_processing_warnings
                            if isinstance(warning, str) and warning.strip()
                        ] if isinstance(raw_processing_warnings, list) else []

                        # Internal metadata in the existing JSON column.
                        # The results endpoint removes this key from public evidence data.
                        safe_evaluation["_processing_warnings"] = (
                            safe_processing_warnings
                        )

                        safe_security_flags = (
                            ["SECURITY_REVIEW_REQUIRED"]
                            if report.get("security_flags")
                            else []
                        )

                        response_result = {
                            "candidate_reference": candidate_reference,
                            "file_name": safe_filename,
                            "status": "Processed",
                            "overall_score": score_values["overall_score"],
                            "human_review_required": True,
                            "security_flags": safe_security_flags,
                            "processing_warnings": safe_processing_warnings,
                        }

            except Exception:
                failure_message = (
                    "Unable to process this file. Check that it is a "
                    "valid, readable resume."
                )

        if failure_message is not None:
            persist_file_failure()
            results.append(failed_result(failure_message))
            failed_count += 1
            continue

        candidate = Candidate(
            original_file_name=safe_filename,
            storage_key=None,
            file_sha256=file_hash,
        )

        screening_result = ScreeningResult(
            screening_id=screening_id,
            candidate=candidate,
            candidate_reference=candidate_reference,
            **score_values,
            evaluation_data=safe_evaluation,
            security_flags=safe_security_flags,
            human_review_required=True,
        )

        try:
            db.add(candidate)
            db.add(screening_result)
            db.flush()

            db.execute(
                update(Screening)
                .where(Screening.id == screening_id)
                .values(
                    processed_files=Screening.processed_files + 1,
                    successful_files=Screening.successful_files + 1,
                )
            )

            db.commit()

        except Exception:
            mark_screening_failed_after_rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not save candidate results and progress.",
            )

        existing_references.add(candidate_reference)
        seen_hashes.add(file_hash)
        results.append(response_result)
        successful_count += 1

    screening = db.get(Screening, screening_id)

    if screening is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Screening record could not be reloaded.",
        )

    if screening.processed_files != (
        screening.successful_files + screening.failed_files
    ):
        mark_screening_failed_after_rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Screening progress counters are inconsistent.",
        )

    if screening.successful_files == 0:
        screening.status = "FAILED"
    elif screening.failed_files > 0:
        screening.status = "PARTIAL"
    else:
        screening.status = "COMPLETED"

    screening.completed_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(screening)
    except Exception:
        mark_screening_failed_after_rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not finalize screening.",
        )

    return {
        "screening_id": str(screening.id),
        "status": screening.status,
        "total_files": screening.total_files,
        "processed_files": screening.processed_files,
        "successful_files": screening.successful_files,
        "failed_files": screening.failed_files,
        "successful_count": successful_count,
        "failed_count": failed_count,
        "results": results,
    }


@app.get(
    f"{settings.API_V1_PREFIX}/screenings/{{screening_id}}/status",
    response_model=ScreeningStatusResponse,
)
def get_screening_status(
    screening_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr_user),
) -> ScreeningStatusResponse:
    """Return persisted file-processing progress for an HR user's screening."""

    screening = db.scalar(
        select(Screening)
        .join(Job, Screening.job_id == Job.id)
        .where(
            Screening.id == screening_id,
            Job.created_by_user_id == current_user.id,
        )
    )

    if screening is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Screening not found.",
        )

    progress_percentage = (
        round(screening.processed_files / screening.total_files * 100, 2)
        if screening.total_files > 0
        else 0.0
    )

    return ScreeningStatusResponse(
        screening_id=screening.id,
        status=screening.status,
        total_files=screening.total_files,
        processed_files=screening.processed_files,
        successful_files=screening.successful_files,
        failed_files=screening.failed_files,
        progress_percentage=progress_percentage,
        created_at=screening.created_at,
        started_at=screening.started_at,
        completed_at=screening.completed_at,
    )


@app.get(
    f"{settings.API_V1_PREFIX}/screenings/{{screening_id}}/results",
    response_model=ScreeningResultsResponse,
)
def get_screening_results(
    screening_id: UUID,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr_user),
) -> ScreeningResultsResponse:
    """Retrieve persisted, privacy-safe results for an HR user's screening."""

    screening = db.scalar(
        select(Screening)
        .join(Job, Screening.job_id == Job.id)
        .where(
            Screening.id == screening_id,
            Job.created_by_user_id == current_user.id,
        )
    )

    if screening is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Screening not found.",
        )

    total_count = db.scalar(
        select(func.count(ScreeningResult.id)).where(
            ScreeningResult.screening_id == screening.id
        )
    ) or 0

    statement = (
        select(ScreeningResult, Candidate)
        .join(
            Candidate,
            ScreeningResult.candidate_id == Candidate.id,
        )
        .where(ScreeningResult.screening_id == screening.id)
        .order_by(
            ScreeningResult.overall_score.desc(),
            ScreeningResult.created_at.asc(),
        )
        .limit(limit)
        .offset(offset)
    )

    rows = db.execute(statement).all()

    results = [
        {
            "id": result.id,
            "candidate_reference": result.candidate_reference,
            "file_name": candidate.original_file_name,
            "technical_skills_score": result.technical_skills_score,
            "relevant_experience_score": result.relevant_experience_score,
            "project_experience_score": result.project_experience_score,
            "role_alignment_score": result.role_alignment_score,
            "certifications_score": result.certifications_score,
            "overall_score": result.overall_score,
            "evaluation_data": {
                key: value
                for key, value in (result.evaluation_data or {}).items()
                if key != "_processing_warnings"
            },
            "security_flags": result.security_flags,
            "processing_warnings": (
                result.evaluation_data or {}
            ).get("_processing_warnings", []),
            "human_review_required": result.human_review_required,
            "created_at": result.created_at,
        }
        for result, candidate in rows
    ]

    return ScreeningResultsResponse(
        screening_id=screening.id,
        status=screening.status,
        total_files=screening.total_files,
        processed_files=screening.processed_files,
        successful_files=screening.successful_files,
        failed_files=screening.failed_files,
        created_at=screening.created_at,
        completed_at=screening.completed_at,
        total_count=total_count,
        limit=limit,
        offset=offset,
        results=results,
    )

@app.get(
    f"{settings.API_V1_PREFIX}/screenings/{{screening_id}}/export/{{export_format}}",
)
def export_screening_report(
    screening_id: UUID,
    export_format: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr_user),
):
    import csv
    import io
    import json
    import sys
    from fastapi.responses import Response

    fmt = export_format.lower().strip()
    if fmt not in {"pdf", "docx", "csv", "json"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported format. Use one of: pdf, docx, csv, json.",
        )

    screening = db.scalar(
        select(Screening)
        .join(Job, Screening.job_id == Job.id)
        .where(
            Screening.id == screening_id,
            Job.created_by_user_id == current_user.id,
        )
    )
    if not screening:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Screening not found.",
        )

    job = db.get(Job, screening.job_id)
    job_title = job.title if job else "Not specified"
    rows = list(
        db.scalars(
            select(ScreeningResult)
            .where(ScreeningResult.screening_id == screening_id)
            .order_by(ScreeningResult.overall_score.desc())
        ).all()
    )

    serialized_results = [
        {
            "candidate_reference": r.candidate_reference,
            "overall_score": r.overall_score,
            "technical_skills_score": r.technical_skills_score,
            "relevant_experience_score": r.relevant_experience_score,
            "project_experience_score": r.project_experience_score,
            "role_alignment_score": r.role_alignment_score,
            "certifications_score": r.certifications_score,
            "security_flags": r.security_flags or [],
            "human_review_required": r.human_review_required,
            "evaluation_data": r.evaluation_data or {},
        }
        for r in rows
    ]

    full_report = {
        "screening_id": str(screening.id),
        "job_title": job_title,
        "status": screening.status,
        "total_candidates": len(serialized_results),
        "results": serialized_results,
    }

    if fmt == "json":
        return Response(
            content=json.dumps(full_report, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="screening_{screening_id}.json"'},
        )

    if fmt == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            "candidate_reference",
            "overall_score",
            "technical_skills_score",
            "relevant_experience_score",
            "project_experience_score",
            "role_alignment_score",
            "certifications_score",
            "human_review_required",
            "security_flags",
        ])
        for r in serialized_results:
            writer.writerow([
                r["candidate_reference"],
                r["overall_score"],
                r["technical_skills_score"],
                r["relevant_experience_score"],
                r["project_experience_score"],
                r["role_alignment_score"],
                r["certifications_score"],
                r["human_review_required"],
                "; ".join(str(x) for x in r["security_flags"]),
            ])
        return Response(
            content=buf.getvalue().encode("utf-8"),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="screening_{screening_id}.csv"'},
        )

    src_path = str(Path(r"C:\Users\bodha\Aurelia-frontend-inspection\src"))
    if src_path not in sys.path:
        sys.path.insert(0, src_path)

    from resume_agent.reporting.report_generator import (
        generate_screening_docx,
        generate_screening_pdf,
    )

    if fmt == "pdf":
        pdf_bytes = generate_screening_pdf(full_report)
        return Response(
            content=bytes(pdf_bytes),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="screening_{screening_id}.pdf"'},
        )

    docx_bytes = generate_screening_docx(full_report)
    return Response(
        content=bytes(docx_bytes),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="screening_{screening_id}.docx"'},
    )
