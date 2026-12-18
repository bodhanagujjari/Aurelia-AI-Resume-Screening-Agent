
import re

from src.resume_agent.schemas import (
    CandidateEvaluation,
    CandidateReport,
    BranchEvaluation,
    EvidenceItem,
    EvidenceStatus,
    EvidenceDepth,
    JobDescriptionAnalysis,
)

from src.resume_agent.analysis.resume_analyzer import analyze_resume
from src.resume_agent.evaluation.evidence_verifier import (
    verify_evidence_quote,
    classify_evidence_depth,
)
from src.resume_agent.evaluation.scoring_engine import calculate_weighted_score


ACTION_WORDS = [
    "developed", "implemented", "built", "designed", "created",
    "deployed", "integrated", "managed", "tested", "automated",
    "optimized", "maintained", "programmed", "configured",
]

SECTION_HEADINGS = {
    "professional summary", "summary", "objective", "education",
    "skills", "technical skills", "core skills", "work experience",
    "experience", "professional experience", "internships",
    "projects", "academic projects", "personal projects",
    "certifications", "certificates", "achievements",
    "languages", "publications", "volunteering",
}


def _clean_lines(text: str) -> list[str]:
    return [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]


def _is_heading(line: str) -> bool:
    cleaned = re.sub(
        r"[:\-–—]+$",
        "",
        line.strip(),
    ).casefold()

    return cleaned in SECTION_HEADINGS


def _extract_section(
    text: str,
    section_names: set[str],
) -> list[str]:
    """Extract lines belonging to a named resume section."""

    collected = []
    active = False

    for line in _clean_lines(text):
        cleaned = re.sub(
            r"[:\-–—]+$",
            "",
            line.strip(),
        ).casefold()

        if cleaned in section_names:
            active = True
            continue

        if _is_heading(line):
            active = False
            continue

        if active:
            collected.append(line)

    return collected


def _matches_skill(text: str, skill: str) -> bool:
    pattern = (
        rf"(?<![A-Za-z0-9])"
        rf"{re.escape(skill)}"
        rf"(?![A-Za-z0-9])"
    )

    return bool(
        re.search(pattern, text, re.IGNORECASE)
    )


def _tokens(text: str) -> set[str]:
    words = re.findall(
        r"[a-zA-Z][a-zA-Z0-9+#.]*",
        text.casefold(),
    )

    ignored = {
        "the", "and", "for", "with", "from", "that", "this",
        "are", "was", "were", "will", "have", "has", "had",
        "you", "your", "our", "their", "they", "who", "what",
        "how", "all", "any", "not", "but", "can", "may",
        "job", "role", "work", "working", "years", "year",
        "experience", "responsibilities", "requirements",
        "skills", "ability", "knowledge", "using",
    }

    return {
        word.strip(".")
        for word in words
        if len(word.strip(".")) > 2 and word not in ignored
    }


def _verified_item(
    original_text: str,
    quote: str,
    requirement: str,
    explanation: str,
) -> EvidenceItem | None:
    """Return an evidence item only if its quote exists in the original."""

    result = verify_evidence_quote(
        original_text,
        quote,
    )

    if not result["verified"]:
        return None

    depth = classify_evidence_depth(
        quote,
        ACTION_WORDS,
    )

    return EvidenceItem(
        requirement=requirement,
        status=(
            EvidenceStatus.EVIDENCED
            if depth == EvidenceDepth.APPLIED
            else EvidenceStatus.LIMITED
        ),
        exact_quote=quote,
        evidence_depth=depth,
        explanation=explanation,
    )


def _find_skill_quote(
    skill: str,
    sanitized_text: str,
    project_statements: list[str],
    experience_statements: list[str],
) -> str | None:
    """
    Prefer practical project/experience evidence.
    Use the Skills section only as keyword-only evidence.
    Avoid treating a job title or summary as proof of a skill.
    """

    practical_lines = (
        project_statements + experience_statements
    )

    for line in practical_lines:
        line = line.strip()

        if not line:
            continue

        if not _matches_skill(line, skill):
            continue

        if (
            classify_evidence_depth(line, ACTION_WORDS)
            == EvidenceDepth.APPLIED
        ):
            return line

    skills_section = _extract_section(
        sanitized_text,
        {"skills", "technical skills", "core skills"},
    )

    for line in skills_section:
        if _matches_skill(line, skill):
            return line.strip()

    return None


def _experience_assessment(
    statements: list[str],
    job_analysis: JobDescriptionAnalysis,
) -> tuple[float, EvidenceStatus, str, str | None]:
    """
    Assess experience using job-related evidence.

    Total stated experience is kept separate from role-relevant experience.
    Only matching experience statements contribute to this score.
    """

    useful_lines = [
        line.strip()
        for line in statements
        if line.strip() and not _is_heading(line)
    ]

    if not useful_lines:
        return (
            0.0,
            EvidenceStatus.NOT_EVIDENCED,
            "No clear experience-related information was identified.",
            None,
        )

    fresher_line = next(
        (
            line
            for line in useful_lines
            if re.search(
                r"\b(fresher|no full[- ]time|no professional experience)\b",
                line,
                re.IGNORECASE,
            )
        ),
        None,
    )

    if fresher_line:
        return (
            0.0,
            EvidenceStatus.LIMITED,
            "The resume describes the candidate as a fresher or states "
            "that professional experience is absent. Relevant internships "
            "and projects should be reviewed separately.",
            fresher_line,
        )

    # Build job-related terms from the job title, skills and responsibilities.
    skills = (
        job_analysis.required_skills
        + job_analysis.preferred_skills
    )

    stop_words = {
        "the", "and", "for", "with", "from", "that", "this",
        "are", "was", "were", "will", "have", "has", "had",
        "you", "your", "our", "their", "they", "who", "what",
        "how", "all", "any", "not", "but", "can", "may",
        "job", "role", "work", "working", "years", "year",
        "experience", "responsibilities", "requirements",
        "skills", "ability", "knowledge", "using",
        "required", "preferred", "candidate", "strong",
        "good", "must", "should", "been", "being",
    }

    def meaningful_tokens(text: str) -> set[str]:
        return {
            token
            for token in _tokens(text)
            if len(token) > 2 and token not in stop_words
        }

    title_terms = meaningful_tokens(job_analysis.job_title)

    skill_names = [
        skill.skill_name
        for skill in skills
    ]

    responsibility_terms = [
        meaningful_tokens(item)
        for item in job_analysis.responsibilities
    ]
    responsibility_terms = [
        terms for terms in responsibility_terms if terms
    ]

    def is_role_relevant(line: str) -> bool:
        line_terms = meaningful_tokens(line)

        # Exact skill-name matching is stronger than general token overlap.
        if any(
            _matches_skill(line, skill_name)
            for skill_name in skill_names
        ):
            return True

        # Compare the experience statement with the job title.
        if title_terms:
            title_overlap = len(line_terms & title_terms) / len(title_terms)
            if title_overlap >= 0.5:
                return True

        # Compare with each individual job responsibility.
        for required_terms in responsibility_terms:
            overlap = len(line_terms & required_terms) / len(required_terms)
            if overlap >= 0.4:
                return True

        return False

    relevant_lines = [
        line for line in useful_lines
        if is_role_relevant(line)
    ]

    duration_pattern = (
        r"(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)"
    )

    # Extract total stated experience independently of role relevance.
    total_duration_evidence = []

    for line in useful_lines:
        for value in re.findall(
            duration_pattern,
            line,
            re.IGNORECASE,
        ):
            total_duration_evidence.append((float(value), line))

    total_years = (
        max(total_duration_evidence, key=lambda item: item[0])[0]
        if total_duration_evidence
        else None
    )

    # Do not award relevant-experience points for unrelated work.
    if not relevant_lines:
        evidence_line = (
            max(total_duration_evidence, key=lambda item: item[0])[1]
            if total_duration_evidence
            else useful_lines[0]
        )

        if total_years is not None:
            explanation = (
                f"The resume states approximately {total_years:g} years "
                "of total experience, but the extracted work statements "
                "do not establish experience relevant to this job description. "
                "Total experience and role-relevant experience are assessed "
                "separately."
            )
        else:
            explanation = (
                "Experience-related information is present, but no sufficiently "
                "matching evidence of experience relevant to this job description "
                "was identified."
            )

        return (
            0.0,
            EvidenceStatus.LIMITED,
            explanation,
            evidence_line,
        )

    # Duration counts toward the score only when it appears in a relevant line.
    relevant_duration_evidence = []

    for line in relevant_lines:
        for value in re.findall(
            duration_pattern,
            line,
            re.IGNORECASE,
        ):
            relevant_duration_evidence.append((float(value), line))

    if relevant_duration_evidence:
        reported_years, evidence_line = max(
            relevant_duration_evidence,
            key=lambda item: item[0],
        )

        minimum_years = job_analysis.minimum_experience_years

        if minimum_years and minimum_years > 0:
            score = min(reported_years / minimum_years, 1.0) * 100
            explanation = (
                f"The resume states approximately {reported_years:g} years "
                f"in matching experience evidence. The job description "
                f"specifies {minimum_years:g} minimum years. The relevance "
                "and duration still require recruiter verification."
            )
        else:
            score = 70.0
            explanation = (
                f"The resume states approximately {reported_years:g} years "
                "in matching experience evidence. No minimum duration was "
                "specified. Recruiter verification is required."
            )

        return (
            round(score, 2),
            EvidenceStatus.EVIDENCED,
            explanation,
            evidence_line,
        )

    # Relevant work is present, but the duration is not established.
    return (
        50.0,
        EvidenceStatus.LIMITED,
        "Job-related experience evidence was identified, but its duration "
        "could not be established. The recruiter should verify the candidate's "
        "responsibilities and experience period.",
        relevant_lines[0],
    )

def _project_assessment(
    project_statements: list[str],
    job_analysis: JobDescriptionAnalysis,
) -> tuple[float, EvidenceStatus, list[str]]:
    """Score only project-section statements against job requirements."""

    projects = [
        line
        for line in project_statements
        if not _is_heading(line)
    ]

    if not projects:
        return (
            0.0,
            EvidenceStatus.NOT_EVIDENCED,
            [],
        )

    job_text = " ".join(
        [
            job_analysis.job_title,
            *[
                item.skill_name
                for item in job_analysis.required_skills
            ],
            *[
                item.skill_name
                for item in job_analysis.preferred_skills
            ],
            *job_analysis.responsibilities,
            *job_analysis.qualifications,
        ]
    )

    job_terms = _tokens(job_text)

    if not job_terms:
        return (
            0.0,
            EvidenceStatus.NOT_EVIDENCED,
            [],
        )

    relevant_projects = []
    applied_count = 0

    for project in projects:
        overlap = _tokens(project) & job_terms

        if overlap:
            relevant_projects.append(project)

            if (
                classify_evidence_depth(project, ACTION_WORDS)
                == EvidenceDepth.APPLIED
            ):
                applied_count += 1

    if not relevant_projects:
        return (
            0.0,
            EvidenceStatus.NOT_EVIDENCED,
            [],
        )

    relevance_ratio = (
        len(relevant_projects) / len(projects)
    )

    application_ratio = (
        applied_count / len(relevant_projects)
    )

    score = (
        70 * relevance_ratio
        + 30 * application_ratio
    )

    status = (
        EvidenceStatus.EVIDENCED
        if applied_count > 0
        else EvidenceStatus.LIMITED
    )

    return (
        round(score, 2),
        status,
        relevant_projects,
    )


def _role_alignment(
    job_analysis: JobDescriptionAnalysis,
    evidence_statements: list[str],
) -> tuple[float, EvidenceStatus, str]:
    """Compare job-related terms with project and experience evidence."""

    job_text = " ".join(
        [
            *[
                item.skill_name
                for item in job_analysis.required_skills
            ],
            *[
                item.skill_name
                for item in job_analysis.preferred_skills
            ],
            *job_analysis.responsibilities,
            *job_analysis.qualifications,
        ]
    )

    job_terms = _tokens(job_text)
    resume_terms = _tokens(
        " ".join(evidence_statements)
    )

    if not job_terms or not resume_terms:
        return (
            0.0,
            EvidenceStatus.NOT_EVIDENCED,
            "Insufficient job-related project or experience information "
            "was available to assess role alignment.",
        )

    matched = job_terms & resume_terms
    score = len(matched) / len(job_terms) * 100

    if matched:
        return (
            round(score, 2),
            EvidenceStatus.EVIDENCED,
            f"Found {len(matched)} overlapping job-related terms "
            f"out of {len(job_terms)} assessed terms. This is a "
            "preliminary text-based alignment measure.",
        )

    return (
        0.0,
        EvidenceStatus.NOT_EVIDENCED,
        "No clear job-related overlap was identified.",
    )


def _certification_assessment(
    original_text: str,
    sanitized_text: str,
    job_analysis: JobDescriptionAnalysis,
) -> tuple[float, EvidenceStatus, list[EvidenceItem]]:
    """Assess certification evidence using conservative keyword relevance."""

    certification_lines = _extract_section(
        sanitized_text,
        {"certifications", "certificates"},
    )

    for line in _clean_lines(sanitized_text):
        if re.search(
            r"\b(certification|certified|certificate)\b",
            line,
            re.IGNORECASE,
        ) and line not in certification_lines:
            if not _is_heading(line):
                certification_lines.append(line)

    if not certification_lines:
        return (
            0.0,
            EvidenceStatus.NOT_EVIDENCED,
            [
                EvidenceItem(
                    requirement="Relevant certifications",
                    status=EvidenceStatus.NOT_EVIDENCED,
                    explanation="No certification entry was identified.",
                )
            ],
        )

    job_terms = _tokens(
        " ".join(
            [
                job_analysis.job_title,
                *[
                    item.skill_name
                    for item in job_analysis.required_skills
                ],
                *[
                    item.skill_name
                    for item in job_analysis.preferred_skills
                ],
            ]
        )
    )

    items = []
    relevance_ratios = []

    for line in certification_lines:
        item = _verified_item(
            original_text,
            line,
            "Certification",
            "Certification entry extracted from the resume. "
            "Its relevance and authenticity require recruiter verification.",
        )

        if item:
            items.append(item)

            certification_terms = _tokens(line)
            relevant_terms = certification_terms & job_terms

            if certification_terms:
                relevance_ratios.append(
                    len(relevant_terms) / len(certification_terms)
                )

    if not items:
        return (
            0.0,
            EvidenceStatus.NOT_EVIDENCED,
            [
                EvidenceItem(
                    requirement="Relevant certifications",
                    status=EvidenceStatus.NOT_EVIDENCED,
                    explanation=(
                        "Certification text could not be verified "
                        "against the original resume."
                    ),
                )
            ],
        )

    score = (
        round(max(relevance_ratios) * 100, 2)
        if relevance_ratios
        else 0.0
    )

    return (
        score,
        EvidenceStatus.LIMITED,
        items,
    )


def _requirement_evidence_items(
    original_text: str,
    sanitized_text: str,
    requirements: list[str],
    evidence_lines: list[str],
    category: str,
) -> list[EvidenceItem]:
    """Match individual JD requirements using preliminary keyword overlap.

    This is not semantic AI. Every displayed quotation is verified against
    the original resume text, and a human reviewer must confirm relevance.
    """

    items = []

    for requirement in requirements:
        requirement_terms = _tokens(requirement)

        if not requirement_terms:
            items.append(
                EvidenceItem(
                    requirement=f"{category}: {requirement}",
                    status=EvidenceStatus.NOT_EVIDENCED,
                    explanation=(
                        "The requirement did not contain enough usable "
                        "terms for matching."
                    ),
                )
            )
            continue

        best_line = None
        best_ratio = 0.0

        for line in evidence_lines:
            line_terms = _tokens(line)

            if not line_terms:
                continue

            overlap = requirement_terms & line_terms
            ratio = len(overlap) / len(requirement_terms)

            if ratio > best_ratio:
                best_ratio = ratio
                best_line = line

        if best_line and best_ratio >= 0.30:
            verified_item = _verified_item(
                original_text,
                best_line,
                f"{category}: {requirement}",
                (
                    "Potential matching evidence was found using "
                    f"keyword overlap ({best_ratio:.0%}). A human reviewer "
                    "must confirm the actual relevance."
                ),
            )

            if verified_item:
                items.append(verified_item)
                continue

        items.append(
            EvidenceItem(
                requirement=f"{category}: {requirement}",
                status=EvidenceStatus.NOT_EVIDENCED,
                explanation=(
                    "No sufficiently matching, verifiable resume statement "
                    "was identified. This means evidence was not found; it "
                    "does not prove the candidate lacks the qualification."
                ),
            )
        )

    return items


def _education_evidence_items(
    original_text: str,
    sanitized_text: str,
    education_requirements: list[str],
) -> list[EvidenceItem]:
    """Evaluate JD education requirements against the resume Education section."""

    education_lines = _extract_section(
        sanitized_text,
        {"education"},
    )

    if not education_requirements:
        return [
            EvidenceItem(
                requirement="Education",
                status=EvidenceStatus.NOT_EVIDENCED,
                explanation=(
                    "No specific education requirement was extracted "
                    "from the job description."
                ),
            )
        ]

    return _requirement_evidence_items(
        original_text,
        sanitized_text,
        education_requirements,
        education_lines,
        "Education",
    )


def evaluate_candidate(
    candidate_id: str,
    original_resume_text: str,
    sanitized_resume_text: str,
    job_analysis: JobDescriptionAnalysis,
) -> CandidateReport:
    """
    Evaluate resume evidence against a job description.

    Scores are heuristic evidence-coverage indicators, not probabilities
    or automated hiring decisions.
    """

    if (
        not isinstance(original_resume_text, str)
        or not original_resume_text.strip()
    ):
        raise ValueError(
            "Original resume text cannot be empty."
        )

    if (
        not isinstance(sanitized_resume_text, str)
        or not sanitized_resume_text.strip()
    ):
        raise ValueError(
            "Sanitized resume text cannot be empty."
        )

    resume_data = analyze_resume(
        sanitized_resume_text
    )

    # 1. Extract only actual Projects section content.
    raw_project_lines = _extract_section(
        sanitized_resume_text,
        {
            "projects",
            "academic projects",
            "personal projects",
        },
    )

    # 2. Join PDF-extracted lines.
    # This repairs titles split across separate extracted lines,
    # such as "Expense" followed by "Tracker — Built..."
    project_text = " ".join(raw_project_lines)

    # 3. Split separate project entries at sentence boundaries
    # when the next entry has a title followed by an em dash,
    # en dash or hyphen.
    project_statements = re.split(
        r"(?<=[.!?])\s+(?=[A-Z][A-Za-z ]{0,40}\s+[—–-]\s*)",
        project_text,
    )

    project_statements = [
        line.strip()
        for line in project_statements
        if line.strip()
    ]

    experience_statements = [
        line
        for line in resume_data["experience_statements"]
        if not _is_heading(line)
    ]

    # 4. Technical skills
    skill_items = []
    required_scores = []
    preferred_scores = []
    interview_questions = []

    all_skills = (
        [
            (skill, True)
            for skill in job_analysis.required_skills
        ]
        + [
            (skill, False)
            for skill in job_analysis.preferred_skills
        ]
    )

    for skill, is_required in all_skills:
        name = skill.skill_name

        quote = _find_skill_quote(
            name,
            sanitized_resume_text,
            project_statements,
            experience_statements,
        )

        if quote:
            item = _verified_item(
                original_resume_text,
                quote,
                name,
                "The skill appears in resume evidence. Practical action "
                "is distinguished from a keyword-only mention.",
            )

            if item:
                skill_items.append(item)

                score = (
                    100.0
                    if item.evidence_depth == EvidenceDepth.APPLIED
                    else 50.0
                )
            else:
                skill_items.append(
                    EvidenceItem(
                        requirement=name,
                        status=EvidenceStatus.NOT_EVIDENCED,
                        explanation="The extracted quote could not be "
                        "verified against the original resume.",
                    )
                )

                score = 0.0
        else:
            skill_items.append(
                EvidenceItem(
                    requirement=name,
                    status=EvidenceStatus.NOT_EVIDENCED,
                    explanation="No suitable skill evidence was found "
                    "in project, experience or skills sections.",
                )
            )

            score = 0.0

        if is_required:
            required_scores.append(score)
        else:
            preferred_scores.append(score)

        if is_required and score == 0:
            interview_questions.append(
                f"Can you describe your experience with {name} "
                "and provide a practical example?"
            )

        elif is_required and score == 50:
            interview_questions.append(
                f"Can you explain how you have applied {name} "
                "in a project or practical task?"
            )

    if required_scores:
        technical_score = (
            sum(required_scores) / len(required_scores)
        )

        if preferred_scores:
            preferred_average = (
                sum(preferred_scores) / len(preferred_scores)
            )

            technical_score = (
                technical_score * 0.85
                + preferred_average * 0.15
            )

    elif preferred_scores:
        technical_score = (
            sum(preferred_scores) / len(preferred_scores)
        )

    else:
        technical_score = 0.0

    skill_branch = BranchEvaluation(
        branch_name="Technical Skill Evaluation",
        evidence_items=skill_items,
        summary=(
            f"Evaluated {len(all_skills)} required and preferred skills. "
            "Applied evidence and keyword-only evidence are scored differently."
        ),
    )

    # 5. Experience evaluation
    (
        experience_score,
        experience_status,
        experience_explanation,
        experience_quote,
    ) = _experience_assessment(
        experience_statements,
        job_analysis,
    )

    experience_items = []

    if experience_quote:
        verified = _verified_item(
            original_resume_text,
            experience_quote,
            "Relevant experience",
            experience_explanation,
        )

        if verified:
            experience_items.append(
                verified.model_copy(
                    update={
                        "status": experience_status
                    }
                )
            )

    if not experience_items:
        experience_items.append(
            EvidenceItem(
                requirement="Relevant experience",
                status=experience_status,
                explanation=experience_explanation,
            )
        )

    if experience_status != EvidenceStatus.EVIDENCED:
        interview_questions.append(
            "Can you describe relevant internships, work experience "
            "or practical responsibilities?"
        )

    experience_branch = BranchEvaluation(
        branch_name="Experience Evaluation",
        evidence_items=experience_items,
        summary=experience_explanation,
    )

    # 6. Project evaluation
    (
        project_score,
        project_status,
        relevant_projects,
    ) = _project_assessment(
        project_statements,
        job_analysis,
    )

    project_items = []

    for statement in relevant_projects:
        item = _verified_item(
            original_resume_text,
            statement,
            "Relevant project experience",
            "Project statement overlaps with job-related skills or "
            "responsibilities. The quote is verified against the resume.",
        )

        if item:
            project_items.append(item)

    if not project_items:
        project_items.append(
            EvidenceItem(
                requirement="Relevant project experience",
                status=project_status,
                explanation="No relevant, verifiable project evidence "
                "was identified.",
            )
        )

    # 7. Role alignment
    role_statements = (
        project_statements + experience_statements
    )

    (
        role_score,
        role_status,
        role_explanation,
    ) = _role_alignment(
        job_analysis,
        role_statements,
    )

    role_item = EvidenceItem(
        requirement="Role alignment",
        status=role_status,
        explanation=role_explanation,
    )

    # 8. Certifications
    (
        certification_score,
        certification_status,
        certification_items,
    ) = _certification_assessment(
        original_resume_text,
        sanitized_resume_text,
        job_analysis,
    )

    # 9. Build report branches
    education_items = _education_evidence_items(
        original_resume_text,
        sanitized_resume_text,
        job_analysis.education_requirements,
    )

    qualification_items = _requirement_evidence_items(
        original_resume_text,
        sanitized_resume_text,
        job_analysis.qualifications,
        project_statements + experience_statements,
        "Qualification",
    )

    responsibility_items = _requirement_evidence_items(
        original_resume_text,
        sanitized_resume_text,
        job_analysis.responsibilities,
        project_statements + experience_statements,
        "Responsibility",
    )

    requirement_branch = BranchEvaluation(
        branch_name="Requirement Evaluation",
        evidence_items=[
            *project_items,
            role_item,
            *certification_items,
            *education_items,
            *qualification_items,
            *responsibility_items,
        ],
        summary=(
            "Evaluated project relevance, role alignment, certifications, "
            "education, qualifications and responsibility evidence. "
            "Requirement matching uses preliminary keyword overlap and "
            "requires human review."
        ),
    )

    evaluation = CandidateEvaluation(
        skill_evaluation=skill_branch,
        experience_evaluation=experience_branch,
        requirement_evaluation=requirement_branch,
        interview_questions=interview_questions,
    )

    # 10. Calculate weighted score
    candidate_score = calculate_weighted_score(
        technical_skills_score=round(technical_score, 2),
        relevant_experience_score=round(experience_score, 2),
        project_experience_score=round(project_score, 2),
        role_alignment_score=round(role_score, 2),
        certifications_score=round(certification_score, 2),
    )

    # 11. Return human-review report
    return CandidateReport(
        candidate_id=candidate_id,
        evaluation=evaluation,
        score=candidate_score,
        security_flags=[],
        human_review_required=True,
        recommendation_note=(
            "Decision support only. Scores are heuristic evidence-coverage "
            "indicators, not probabilities or automated hiring decisions. "
            "A human recruiter must verify evidence and make all hiring "
            "decisions. Resume claims and certifications are not independently "
            "authenticated by this system."
        ),
    )
