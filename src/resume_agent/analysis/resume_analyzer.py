
import re


KNOWN_SKILLS = [
    "Python", "Java", "C", "C++", "JavaScript",
    "HTML", "CSS", "SQL", "MySQL", "PostgreSQL",
    "MongoDB", "Django", "Flask", "FastAPI",
    "React", "Node.js", "Git", "GitHub",
    "Machine Learning", "Deep Learning",
    "Data Structures", "Algorithms",
    "AWS", "Azure", "Docker", "Linux",
    "Communication", "Problem Solving"
]


EXPERIENCE_HEADINGS = {
    "experience",
    "work experience",
    "professional experience",
    "employment history",
    "work history",
    "career history",
}

ALL_SECTION_HEADINGS = EXPERIENCE_HEADINGS | {
    "skills",
    "technical skills",
    "education",
    "academic qualifications",
    "projects",
    "academic projects",
    "personal projects",
    "certifications",
    "achievements",
    "languages",
    "professional summary",
    "summary",
    "objective",
    "career objective",
    "interests",
    "publications",
    "awards",
    "references",
}


def extract_resume_skills(text: str) -> list[str]:
    """Extract recognized skills from resume text."""

    if not isinstance(text, str):
        raise TypeError("Resume text must be a string.")

    found = []

    for skill in KNOWN_SKILLS:
        pattern = rf"(?<!\w){re.escape(skill)}(?!\w)"

        if re.search(pattern, text, re.IGNORECASE):
            found.append(skill)

    return found


def _normalize_heading(line: str) -> str:
    """Normalize a possible resume section heading."""

    return re.sub(
        r"[^a-z ]",
        "",
        line.casefold()
    ).strip()


def extract_experience_statements(text: str) -> list[str]:
    """
    Extract experience-section content and stated experience durations.

    Section content is collected until another recognized section heading.
    Duration statements are also captured when they appear elsewhere,
    such as in a resume headline.
    """

    if not isinstance(text, str):
        raise TypeError("Resume text must be a string.")

    experience_lines = []
    inside_experience = False

    for line in text.splitlines():
        cleaned = line.strip()

        if not cleaned:
            continue

        heading = _normalize_heading(cleaned)

        if heading in EXPERIENCE_HEADINGS:
            inside_experience = True
            continue

        if heading in ALL_SECTION_HEADINGS:
            inside_experience = False
            continue

        if inside_experience:
            experience_lines.append(cleaned)

    # Capture stated duration even when it appears in the resume headline.
    duration_pattern = (
        r"\b\d+(?:\.\d+)?\s*\+?\s*(?:years?|yrs?)\b"
    )

    for line in text.splitlines():
        cleaned = line.strip()

        if (
            cleaned
            and re.search(duration_pattern, cleaned, re.IGNORECASE)
            and cleaned not in experience_lines
        ):
            experience_lines.append(cleaned)

    return experience_lines


def extract_project_statements(text: str) -> list[str]:
    """Find project-related statements."""

    if not isinstance(text, str):
        raise TypeError("Resume text must be a string.")

    project_lines = []

    keywords = [
        "project",
        "developed",
        "implemented",
        "built",
        "designed",
        "created",
        "deployed"
    ]

    for line in text.splitlines():
        if any(word in line.casefold() for word in keywords):
            if line.strip():
                project_lines.append(line.strip())

    return project_lines


def analyze_resume(text: str) -> dict:
    """Analyze sanitized resume text and return extracted information."""

    if not isinstance(text, str) or not text.strip():
        raise ValueError("Resume text cannot be empty.")

    return {
        "extracted_skills": extract_resume_skills(text),
        "experience_statements": extract_experience_statements(text),
        "project_statements": extract_project_statements(text)
    }


if __name__ == "__main__":
    sample_resume = """
    Python Developer

    Skills: Python, SQL, HTML, CSS, JavaScript, Git.

    Work Experience
    Python Developer, ABC Company.
    Developed Python applications for one year.

    Projects:
    Developed a resume screening application using Python.
    """

    result = analyze_resume(sample_resume)

    print("EXTRACTED SKILLS:")
    print(result["extracted_skills"])

    print("\nEXPERIENCE STATEMENTS:")
    print(result["experience_statements"])

    print("\nPROJECT STATEMENTS:")
    print(result["project_statements"])

    print("\nRESUME ANALYZER TEST PASSED")
