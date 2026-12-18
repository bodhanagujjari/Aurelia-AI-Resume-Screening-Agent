
import os
import re

from pypdf import PdfReader
from docx import Document


# ==========================================
# 1. SKILL DATABASE
# ==========================================

SKILLS = [
    # Programming
    "Python", "Java", "C", "C++", "C#", "JavaScript",
    "TypeScript", "PHP", "Ruby", "Go", "Kotlin", "Swift",
    "R", "Dart",

    # Web development
    "HTML", "CSS", "React", "Angular", "Node.js",
    "Express.js", "Django", "Flask", "Streamlit",
    "Bootstrap", "REST API",

    # Database
    "SQL", "MySQL", "PostgreSQL", "MongoDB",
    "Oracle", "SQLite", "Redis",

    # AI and Data
    "Machine Learning", "Deep Learning",
    "Artificial Intelligence", "Data Science",
    "Data Analytics", "NLP", "Computer Vision",
    "Pandas", "NumPy", "TensorFlow", "PyTorch",
    "Power BI", "Tableau", "Excel",

    # Computer Science
    "Data Structures", "Algorithms", "OOP",
    "DBMS", "Operating Systems", "Computer Networks",
    "Cloud Computing", "Cybersecurity",

    # Tools and platforms
    "Git", "GitHub", "Docker", "Kubernetes",
    "AWS", "Azure", "Google Cloud", "Linux",
    "Jenkins", "Figma",

    # Other professional skills
    "Project Management", "Agile", "Scrum",
    "Communication", "Leadership",
    "Problem Solving", "Teamwork"
]


# ==========================================
# 2. RESUME SECTION HEADINGS
# ==========================================

SECTION_HEADINGS = {

    "summary": [
        "summary", "professional summary", "profile",
        "career objective", "objective", "about me",
        "career profile", "professional profile"
    ],

    "education": [
        "education", "educational qualifications",
        "academic qualifications", "academic background",
        "education details", "academic details"
    ],

    "experience": [
        "experience", "work experience",
        "professional experience", "employment history",
        "work history", "career history"
    ],

    "internships": [
        "internship", "internships", "internship experience",
        "industrial training", "training experience"
    ],

    "projects": [
        "projects", "academic projects",
        "personal projects", "professional projects",
        "project experience"
    ],

    "certifications": [
        "certifications", "certificates",
        "licenses and certifications",
        "professional certifications"
    ],

    "achievements": [
        "achievements", "awards", "honors",
        "accomplishments", "awards and achievements"
    ],

    "skills": [
        "skills", "technical skills", "key skills",
        "core competencies", "areas of expertise",
        "professional skills", "technical expertise"
    ],

    "publications": [
        "publications", "research publications",
        "research papers", "patents"
    ],

    "languages": [
        "languages", "language proficiency"
    ],

    "volunteering": [
        "volunteering", "volunteer experience",
        "community involvement", "social activities"
    ]
}


# ==========================================
# 3. EXTRACT PDF TEXT
# ==========================================

def extract_text_from_pdf(file_path):

    text = ""

    reader = PdfReader(file_path)

    for page in reader.pages:

        extracted = page.extract_text()

        if extracted:
            text += extracted + "\n"

    return text.strip()


# ==========================================
# 4. EXTRACT DOCX TEXT
# ==========================================

def extract_text_from_docx(file_path):

    document = Document(file_path)

    content = []

    for paragraph in document.paragraphs:

        if paragraph.text.strip():
            content.append(paragraph.text)

    for table in document.tables:

        for row in table.rows:

            row_content = [
                cell.text.strip()
                for cell in row.cells
                if cell.text.strip()
            ]

            if row_content:
                content.append(" | ".join(row_content))

    return "\n".join(content)


# ==========================================
# 5. MAIN TEXT EXTRACTION
# ==========================================

def parse_resume(file_path):

    extension = os.path.splitext(file_path)[1].lower()

    if extension == ".pdf":
        return extract_text_from_pdf(file_path)

    elif extension == ".docx":
        return extract_text_from_docx(file_path)

    else:
        raise ValueError(
            "Only PDF and DOCX files are supported."
        )


# ==========================================
# 6. EXTRACT EMAIL
# ==========================================

def extract_email(text):

    matches = re.findall(
        r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b",
        text
    )

    return matches[0] if matches else "Not found"


# ==========================================
# 7. EXTRACT PHONE
# ==========================================

def extract_phone(text):

    matches = re.findall(
        r"(?<!\w)(?:\+?\d{1,3}[-.\s]?)?"
        r"(?:\d{5}[-.\s]?\d{5}|\d{10})"
        r"(?!\w)",
        text
    )

    return matches[0].strip() if matches else "Not found"


# ==========================================
# 8. EXTRACT NAME
# ==========================================

def extract_name(text):

    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]

    excluded = [
        "resume", "curriculum vitae", "email",
        "phone", "mobile", "linkedin", "github",
        "address", "portfolio"
    ]

    for line in lines[:10]:

        if (
            len(line) <= 60
            and len(line.split()) >= 2
            and not re.search(r"[@\d]", line)
            and not any(
                word in line.lower()
                for word in excluded
            )
        ):

            return line

    return "Not found"


# ==========================================
# 9. EXTRACT SKILLS
# ==========================================

def extract_skills(text):

    found = []

    for skill in SKILLS:

        pattern = (
            r"(?<![A-Za-z0-9+#.])"
            + re.escape(skill)
            + r"(?![A-Za-z0-9+#.])"
        )

        if re.search(pattern, text, re.IGNORECASE):
            found.append(skill)

    return found if found else []


# ==========================================
# 10. NORMALIZE SECTION HEADING
# ==========================================

def normalize_heading(text):

    text = text.lower().strip()

    text = re.sub(
        r"[^a-z0-9 ]",
        "",
        text
    )

    return re.sub(r"\s+", " ", text).strip()


# ==========================================
# 11. IDENTIFY SECTION
# ==========================================

def identify_section(line):

    normalized = normalize_heading(line)

    for section, headings in SECTION_HEADINGS.items():

        if normalized in headings:
            return section

    return None


# ==========================================
# 12. EXTRACT ALL RESUME SECTIONS
# ==========================================

def extract_all_sections(text):

    sections = {
        section: []
        for section in SECTION_HEADINGS
    }

    current_section = None

    for line in text.splitlines():

        cleaned = line.strip()

        if not cleaned:
            continue

        detected = identify_section(cleaned)

        if detected:

            current_section = detected
            continue

        if current_section:

            sections[current_section].append(cleaned)

    return {
        section: "\n".join(lines)
        if lines else "Not provided"
        for section, lines in sections.items()
    }


# ==========================================
# 13. EXTRACT CANDIDATE DETAILS
# ==========================================

def extract_candidate_details(text):

    sections = extract_all_sections(text)

    skills = extract_skills(text)

    return {

        "Candidate Name": extract_name(text),

        "Email": extract_email(text),

        "Phone": extract_phone(text),

        "Skills": ", ".join(skills)
        if skills else "Not provided",

        "Summary": sections["summary"],

        "Education": sections["education"],

        "Experience": sections["experience"],

        "Internships": sections["internships"],

        "Projects": sections["projects"],

        "Certifications": sections["certifications"],

        "Achievements": sections["achievements"],

        "Publications": sections["publications"],

        "Languages": sections["languages"],

        "Volunteering": sections["volunteering"]
    }
