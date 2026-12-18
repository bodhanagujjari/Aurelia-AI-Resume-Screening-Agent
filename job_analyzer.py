
import re
from resume_parser import SKILLS


def normalize_text(text):
    return re.sub(r"\s+", " ", text.lower()).strip()


def extract_job_skills(text):
    found_skills = []

    normalized = normalize_text(text)

    for skill in SKILLS:
        pattern = (
            r"(?<![a-z0-9+#.])"
            + re.escape(skill.lower())
            + r"(?![a-z0-9+#.])"
        )

        if re.search(pattern, normalized):
            found_skills.append(skill)

    return found_skills


def clean_line(line):
    line = re.sub(r"\*\*", "", line)
    line = re.sub(r"^#+\s*", "", line)
    return line.strip()


def classify_job_skills(job_description):
    required = []
    preferred = []

    current_section = None

    section_starters = {
        "required": [
            "required skills",
            "must have skills",
            "mandatory skills",
            "essential skills",
            "requirements",
            "required qualifications"
        ],
        "preferred": [
            "preferred skills",
            "good to have skills",
            "nice to have skills",
            "desirable skills",
            "preferred qualifications"
        ]
    }

    other_headings = [
        "education",
        "experience",
        "responsibilities",
        "job responsibilities",
        "job title",
        "qualifications",
        "about the role",
        "about the job",
        "what you will do",
        "what you'll do",
        "benefits",
        "salary",
        "location"
    ]

    for original_line in job_description.splitlines():
        line = clean_line(original_line)
        normalized = normalize_text(line)

        if not normalized:
            continue

        # Identify required or preferred section headings.
        heading_found = False

        for section, headings in section_starters.items():
            for heading in headings:
                if normalized.startswith(heading):
                    current_section = section
                    heading_found = True

                    # Also support skills written on the heading line.
                    remaining = re.sub(
                        r"^" + re.escape(heading) + r"\s*[:\-]?\s*",
                        "",
                        line,
                        flags=re.IGNORECASE
                    )

                    if remaining.strip():
                        target = required if section == "required" else preferred
                        for skill in extract_job_skills(remaining):
                            if skill not in target:
                                target.append(skill)

                    break

            if heading_found:
                break

        if heading_found:
            continue

        # Stop the current skill section at another heading.
        if any(
            normalized.startswith(heading)
            for heading in other_headings
        ):
            current_section = None
            continue

        # Also support inline statements such as:
        # "Required skills include Python and SQL."
        if any(word in normalized for word in [
            "required skills include",
            "must have",
            "mandatory skills include",
            "essential skills include"
        ]):
            current_section = "required"

        elif any(word in normalized for word in [
            "preferred skills include",
            "good to have",
            "nice to have",
            "desirable skills include"
        ]):
            current_section = "preferred"

        if current_section == "required":
            target = required
        elif current_section == "preferred":
            target = preferred
        else:
            continue

        for skill in extract_job_skills(line):
            if skill not in target:
                target.append(skill)

    # A skill cannot be both required and preferred.
    preferred = [
        skill for skill in preferred
        if skill not in required
    ]

    return required, preferred


def extract_education_requirements(job_description):
    education_keywords = [
        "b.tech", "b.e", "bachelor", "b.sc", "bca",
        "m.tech", "m.e", "master", "m.sc", "mca",
        "phd", "diploma", "intermediate", "12th",
        "degree", "graduate"
    ]

    text = normalize_text(job_description)
    found = []

    for keyword in education_keywords:
        if keyword in text and keyword not in found:
            found.append(keyword)

    return found


def extract_experience_requirements(job_description):
    patterns = [
        r"\b\d+\s*[-–to]+\s*\d+\s*\+?\s*(?:years|yrs)\b",
        r"\b\d+\+?\s*(?:years|yrs)\b",
        r"\b(?:fresher|freshers|entry.level)\b",
        r"\b(?:no experience|without experience)\b"
    ]

    text = normalize_text(job_description)
    found = []

    for pattern in patterns:
        matches = re.findall(pattern, text)

        for match in matches:
            if match not in found:
                found.append(match)

    return found


def analyze_job_description(job_description):
    all_skills = extract_job_skills(job_description)

    required_skills, preferred_skills = classify_job_skills(
        job_description
    )

    classified = set(required_skills + preferred_skills)

    other_skills = [
        skill for skill in all_skills
        if skill not in classified
    ]

    return {
        "All Skills": all_skills,
        "Required Skills": required_skills,
        "Preferred Skills": preferred_skills,
        "Other Skills": other_skills,
        "Education Requirements":
            extract_education_requirements(job_description),
        "Experience Requirements":
            extract_experience_requirements(job_description)
    }
