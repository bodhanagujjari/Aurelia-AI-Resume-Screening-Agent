
import re

from src.resume_agent.schemas import (
    JobDescriptionAnalysis,
    SkillRequirement,
)


# --------------------------------------------------
# 1. Skills supported by the current rule-based analyzer
# --------------------------------------------------

KNOWN_SKILLS = [
    "Python",
    "Java",
    "C",
    "C++",
    "C#",
    "JavaScript",
    "TypeScript",
    "HTML",
    "CSS",
    "SQL",
    "MySQL",
    "PostgreSQL",
    "MongoDB",
    "Django",
    "Flask",
    "FastAPI",
    "React",
    "Node.js",
    "Git",
    "GitHub",
    "Machine Learning",
    "Deep Learning",
    "Data Structures",
    "Algorithms",
    "Problem Solving",
    "Communication",
    "AWS",
    "Azure",
    "Docker",
    "Linux",
    "Excel",
    "Power BI",
    "Tableau",
    "TensorFlow",
    "PyTorch",
    "Pandas",
    "NumPy",
    "REST API",
    "Data Analysis",
    "Computer Networks",
    "Operating Systems",
    "DBMS",
    "OOP",
]


# --------------------------------------------------
# 2. Recognized job description section headings
# --------------------------------------------------

SECTION_ALIASES = {
    "required_skills": [
        "required skills",
        "technical skills",
        "key skills",
        "must have skills",
        "mandatory skills",
        "required technical skills",
    ],
    "preferred_skills": [
        "preferred skills",
        "desired skills",
        "good to have skills",
        "nice to have skills",
        "optional skills",
    ],
    "responsibilities": [
        "responsibilities",
        "job responsibilities",
        "roles and responsibilities",
        "key responsibilities",
        "duties",
        "what you will do",
        "role and responsibilities",
    ],
    "qualifications": [
        "qualifications",
        "key qualifications",
        "required qualifications",
        "eligibility criteria",
        "requirements",
    ],
    "education": [
        "education",
        "educational qualifications",
        "academic qualifications",
        "education requirements",
    ],
    "experience": [
        "experience",
        "work experience",
        "experience requirements",
    ],
}


ALL_HEADINGS = [
    heading
    for aliases in SECTION_ALIASES.values()
    for heading in aliases
] + [
    "job title",
    "position",
    "role",
    "about the role",
    "about the job",
    "job description",
    "company description",
    "benefits",
    "about us",
]


# --------------------------------------------------
# 3. General text helpers
# --------------------------------------------------

def clean_text(text: str) -> str:
    """Normalize whitespace without changing the meaning."""

    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def normalize_heading(value: str) -> str:
    """Normalize a section heading for comparison."""

    value = value.strip().lower()
    value = re.sub(r"[^a-z0-9 ]", "", value)
    return re.sub(r"\s+", " ", value)


def identify_heading(line: str):
    """Return the recognized section name for a heading line."""

    cleaned = line.strip()

    if not cleaned:
        return None, ""

    heading_text = re.sub(r"^\s*[\d.]+\s*", "", cleaned)
    heading_text = heading_text.rstrip(":").strip()
    normalized = normalize_heading(heading_text)

    for section_name, aliases in SECTION_ALIASES.items():
        normalized_aliases = [
            normalize_heading(alias) for alias in aliases
        ]

        if normalized in normalized_aliases:
            return section_name, ""

    if normalized in ("job title", "position", "role"):
        return "job_title", ""

    normalized_all_headings = [
        normalize_heading(item) for item in ALL_HEADINGS
    ]

    if normalized in normalized_all_headings:
        return "other", ""

    # Support headings written as "Required Skills: Python, SQL"
    match = re.match(r"^([^:]{2,60}):\s*(.*)$", cleaned)

    if match:
        possible_heading = normalize_heading(match.group(1))

        for section_name, aliases in SECTION_ALIASES.items():
            normalized_aliases = [
                normalize_heading(alias) for alias in aliases
            ]

            if possible_heading in normalized_aliases:
                return section_name, match.group(2).strip()

        if possible_heading in ("job title", "position", "role"):
            return "job_title", match.group(2).strip()

    return None, ""


def extract_sections(text: str) -> dict[str, str]:
    """
    Extract recognizable sections from a job description.

    Text before the first recognized heading is retained
    under the general section.
    """

    sections = {"general": []}
    current_section = "general"

    for line in clean_text(text).splitlines():
        heading, inline_content = identify_heading(line)

        if heading:
            current_section = heading
            sections.setdefault(current_section, [])

            if inline_content:
                sections[current_section].append(inline_content)

        else:
            sections.setdefault(current_section, [])
            sections[current_section].append(line)

    return {
        name: "\n".join(lines).strip()
        for name, lines in sections.items()
    }


def split_items(text: str) -> list[str]:
    """Convert section text into clean individual items."""

    if not text:
        return []

    items = []

    for line in text.splitlines():
        line = line.strip()

        if not line:
            continue

        line = re.sub(r"^\s*[-*•▪◦]\s*", "", line)
        line = re.sub(r"^\s*\d+[.)]\s*", "", line)

        # Split comma-separated, semicolon-separated,
        # and sentence-separated items.
        parts = re.split(r"[,;]\s*|(?<=[.!?])\s+", line)

        for part in parts:
            part = part.strip()

            if part and part not in items:
                items.append(part)

    return items


# --------------------------------------------------
# 4. Skill extraction
# --------------------------------------------------

def find_skills(text: str) -> list[str]:
    """Find known skills mentioned in the supplied text."""

    found = []

    for skill in KNOWN_SKILLS:
        pattern = rf"(?<!\w){re.escape(skill)}(?!\w)"

        if re.search(pattern, text, re.IGNORECASE):
            found.append(skill)

    return found


def extract_skill_requirements(
    sections: dict[str, str],
    full_text: str,
):
    """
    Extract required and preferred skills separately.

    If a preferred section exists, its skills are not
    automatically classified as required.
    """

    preferred_text = sections.get("preferred_skills", "")
    required_text = sections.get("required_skills", "")

    if required_text:
        required_source = required_text
    else:
        required_source = full_text.replace(preferred_text, "")

    required_found = find_skills(required_source)
    preferred_found = find_skills(preferred_text)

    # Do not place a skill in both categories.
    required_found = [
        skill for skill in required_found
        if skill not in preferred_found
    ]

    required = [
        SkillRequirement(
            skill_name=skill,
            required=True,
            importance="High",
        )
        for skill in required_found
    ]

    preferred = [
        SkillRequirement(
            skill_name=skill,
            required=False,
            importance="Medium",
        )
        for skill in preferred_found
    ]

    return required, preferred


# --------------------------------------------------
# 5. Job title extraction
# --------------------------------------------------

def extract_job_title(text: str) -> str:
    """Extract a job title from common JD formats."""

    patterns = [
        r"^\s*Job Title\s*:\s*(.+)$",
        r"^\s*Position\s*:\s*(.+)$",
        r"^\s*Role\s*:\s*(.+)$",
    ]

    for pattern in patterns:
        match = re.search(
            pattern,
            text,
            re.IGNORECASE | re.MULTILINE,
        )

        if match:
            return match.group(1).strip()

    return "Not specified"


# --------------------------------------------------
# 6. Experience extraction
# --------------------------------------------------

def extract_experience(text: str):
    """Extract minimum experience in years."""

    patterns = [
        r"minimum\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*\+?\s*years?",
        r"at\s+least\s+(\d+(?:\.\d+)?)\s*\+?\s*years?",
        r"(\d+(?:\.\d+)?)\s*\+?\s*years?\s+of\s+(?:relevant\s+)?experience",
        r"experience\s*:\s*(\d+(?:\.\d+)?)\s*\+?\s*years?",
    ]

    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)

        if match:
            return float(match.group(1))

    return None


def extract_maximum_experience(text: str):
    """Extract an upper experience limit when explicitly stated."""

    patterns = [
        r"(?:maximum|up\s+to)\s+(\d+(?:\.\d+)?)\s*\+?\s*years?",
        r"(\d+(?:\.\d+)?)\s*(?:to|-)\s*\d+(?:\.\d+)?\s*years?",
    ]

    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)

        if match:
            if "to" in match.group(0).lower() or "-" in match.group(0):
                range_match = re.search(
                    r"(\d+(?:\.\d+)?)\s*(?:to|-)\s*(\d+(?:\.\d+)?)",
                    match.group(0),
                )

                if range_match:
                    return float(range_match.group(2))

            return float(match.group(1))

    return None


# --------------------------------------------------
# 7. Education extraction
# --------------------------------------------------

def extract_education(text: str) -> list[str]:
    """Extract education-related statements."""

    education_patterns = [
        r"\bB\.?\s*Tech\b",
        r"\bB\.?\s*E\.?\b",
        r"\bM\.?\s*Tech\b",
        r"\bM\.?\s*E\.?\b",
        r"\bB\.?\s*Sc\b",
        r"\bM\.?\s*Sc\b",
        r"\bBCA\b",
        r"\bMCA\b",
        r"\bMBA\b",
        r"\bBachelor(?:'s)?\s+degree\b",
        r"\bMaster(?:'s)?\s+degree\b",
        r"\bComputer Science\b",
        r"\bInformation Technology\b",
        r"\brelated field\b",
        r"\bgraduation\b",
        r"\bdiploma\b",
    ]

    statements = split_items(text)
    found = []

    for statement in statements:
        if any(
            re.search(pattern, statement, re.IGNORECASE)
            for pattern in education_patterns
        ):
            found.append(statement)

    return found


# --------------------------------------------------
# 8. Responsibility and qualification extraction
# --------------------------------------------------

def extract_responsibilities(text: str) -> list[str]:
    """Extract responsibility statements from the JD."""

    return split_items(text)


def extract_qualifications(text: str) -> list[str]:
    """Extract qualification statements from the JD."""

    return split_items(text)


# --------------------------------------------------
# 9. Main JD analyzer
# --------------------------------------------------

def analyze_job_description(text: str) -> JobDescriptionAnalysis:
    """
    Analyze a job description and return structured data.

    This is a rule-based analyzer. It extracts information
    using recognized headings, patterns and known skills.
    """

    if not isinstance(text, str) or not text.strip():
        raise ValueError("Job description cannot be empty.")

    text = clean_text(text)
    sections = extract_sections(text)

    required_skills, preferred_skills = (
        extract_skill_requirements(sections, text)
    )

    education_text = sections.get("education", "")
    qualification_text = sections.get("qualifications", "")

    # Extract education requirements from education and
    # qualification sections without scanning the full JD again.
    education_requirements = extract_education(
        education_text + "\n" + qualification_text
    )

    # Remove duplicate education requirements.
    education_requirements = list(dict.fromkeys(
        item.strip()
        for item in education_requirements
        if item.strip()
    ))

    return JobDescriptionAnalysis(
        job_title=extract_job_title(text),
        required_skills=required_skills,
        preferred_skills=preferred_skills,
        minimum_experience_years=extract_experience(text),
        maximum_experience_years=extract_maximum_experience(text),
        education_requirements=education_requirements,
        responsibilities=extract_responsibilities(
            sections.get("responsibilities", "")
        ),
        qualifications=extract_qualifications(
            qualification_text
        ),
    )


# --------------------------------------------------
# 10. Standalone test
# --------------------------------------------------

if __name__ == "__main__":

    sample_jd = """
    Job Title: Python Developer

    Required Skills:
    Python, SQL, HTML, CSS, JavaScript,
    Problem Solving, Data Structures, Algorithms

    Preferred Skills:
    Git, Django

    Minimum 2 years of experience.

    Education:
    Bachelor's degree in Computer Science or related field.

    Responsibilities:
    Develop Python applications.
    Work with databases.
    Test and maintain software.

    Qualifications:
    Strong programming fundamentals.
    Knowledge of software development.
    """

    result = analyze_job_description(sample_jd)

    print("\n========== JOB DESCRIPTION ANALYSIS ==========")

    print("\nJOB TITLE:")
    print(result.job_title)

    print("\nREQUIRED SKILLS:")
    print([skill.skill_name for skill in result.required_skills])

    print("\nPREFERRED SKILLS:")
    print([skill.skill_name for skill in result.preferred_skills])

    print("\nMINIMUM EXPERIENCE:")
    print(result.minimum_experience_years)

    print("\nMAXIMUM EXPERIENCE:")
    print(result.maximum_experience_years)

    print("\nEDUCATION REQUIREMENTS:")
    print(result.education_requirements)

    print("\nRESPONSIBILITIES:")
    print(result.responsibilities)

    print("\nQUALIFICATIONS:")
    print(result.qualifications)

    print("\n===============================================")
    print("JD ANALYZER TEST COMPLETED")
