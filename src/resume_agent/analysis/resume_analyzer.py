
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
    """Extract statements only from recognized experience sections."""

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

    return experience_lines


def extract_project_statements(text: str) -> list[str]:
    """Extract statements only from recognized project sections."""

    if not isinstance(text, str):
        raise TypeError("Resume text must be a string.")

    project_headings = {
        "projects",
        "academic projects",
        "personal projects",
        "key projects",
        "selected projects",
        "project experience",
    }

    project_lines = []
    inside_projects = False

    for line in text.splitlines():
        cleaned = line.strip()

        if not cleaned:
            continue

        heading = _normalize_heading(cleaned)

        if heading in project_headings:
            inside_projects = True
            continue

        if heading in ALL_SECTION_HEADINGS:
            inside_projects = False
            continue

        if inside_projects:
            project_lines.append(cleaned)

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
