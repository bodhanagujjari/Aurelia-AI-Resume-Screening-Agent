
from pathlib import Path

from src.resume_agent.parsing.pdf_parser import extract_text_from_pdf
from src.resume_agent.security.pii_redactor import (
    redact_personal_information,
)
from src.resume_agent.security.content_security import (
    scan_resume_content,
)
from src.resume_agent.analysis.jd_analyzer import (
    analyze_job_description,
)
from src.resume_agent.evaluation.candidate_evaluator import (
    evaluate_candidate,
)
from src.resume_agent.schemas import ScreeningReport


def process_resume(
    pdf_path: str,
    candidate_id: str,
    job_analysis,
):
    """Parse, sanitize, security-scan and evaluate one PDF resume."""

    parsed = extract_text_from_pdf(pdf_path)

    original_text = parsed["extracted_text"]

    if not original_text.strip():
        raise ValueError("No readable resume text was extracted.")

    # Scan original extracted text for suspicious content.
    security_result = scan_resume_content(original_text)

    # Redact personal information before evaluation.
    redaction_result = redact_personal_information(original_text)

    sanitized_text = redaction_result["sanitized_text"]

    # Evaluate the resume using the existing evaluator.
    report = evaluate_candidate(
        candidate_id=candidate_id,
        original_resume_text=original_text,
        sanitized_resume_text=sanitized_text,
        job_analysis=job_analysis,
    )

    # Include PDF parser warnings.
    report.security_flags.extend(parsed["warnings"])

    # Include PII redaction information.
    if redaction_result["redaction_count"] > 0:
        report.security_flags.append(
            f"{redaction_result['redaction_count']} personal "
            "information item(s) were redacted. Types: "
            + ", ".join(redaction_result["redaction_types"])
        )

    # Include content-security findings for human review.
    if security_result["is_suspicious"]:
        report.security_flags.append(
            f"Content security scan detected "
            f"{security_result['total_findings']} suspicious item(s). "
            "Human review is required."
        )

        for finding in security_result["findings"]:
            report.security_flags.append(
                f"{finding['type']}: {finding['message']}"
            )

            if "matched_text" in finding:
                report.security_flags.append(
                    f"Matched text: {finding['matched_text']}"
                )

            if "character_code" in finding:
                report.security_flags.append(
                    f"Character code: {finding['character_code']}; "
                    f"Position: {finding['position']}"
                )

    return report


def run_screening(
    resume_directory: str,
    job_description_text: str,
) -> dict:
    """
    Screen all PDF resumes in a directory against one job description.

    Returns a ScreeningReport, ranking and processing errors.
    """

    folder = Path(resume_directory)

    if not folder.exists() or not folder.is_dir():
        raise FileNotFoundError(
            f"Resume directory not found: {resume_directory}"
        )

    pdf_files = sorted(folder.glob("*.pdf"))

    if not pdf_files:
        raise ValueError(
            "No PDF resumes were found in the specified directory."
        )

    job_analysis = analyze_job_description(job_description_text)

    candidate_reports = []
    processing_errors = []

    for index, pdf_path in enumerate(pdf_files, start=1):
        candidate_id = f"CAND-{index:03d}"

        try:
            report = process_resume(
                pdf_path=str(pdf_path),
                candidate_id=candidate_id,
                job_analysis=job_analysis,
            )

            candidate_reports.append(report)

        except Exception as error:
            processing_errors.append({
                "candidate_id": candidate_id,
                "error": str(error),
            })

    screening_report = ScreeningReport(
        job_title=job_analysis.job_title,
        candidates=candidate_reports,
        human_review_required=True,
    )

    ranking = sorted(
        [
            {
                "candidate_id": candidate.candidate_id,
                "overall_score": candidate.score.overall_score,
                "human_review_required": True,
            }
            for candidate in candidate_reports
        ],
        key=lambda item: item["overall_score"],
        reverse=True,
    )

    return {
        "screening_report": screening_report,
        "ranking": ranking,
        "processing_errors": processing_errors,
        "total_pdfs": len(pdf_files),
        "successfully_screened": len(candidate_reports),
        "failed": len(processing_errors),
    }


if __name__ == "__main__":
    sample_jd = """
    Job Title: Python Developer

    Required Skills:
    Python, SQL, JavaScript

    Preferred Skills:
    Git, Django

    Minimum 2 years of experience.
    """

    print("SCREENING PIPELINE MODULE LOADED.")
    print("Use run_screening() to screen a folder of PDF resumes.")
