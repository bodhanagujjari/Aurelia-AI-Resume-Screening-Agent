import csv
import io
import json
import os
import tempfile
from pathlib import Path

import streamlit as st
from docx import Document
from pypdf import PdfReader

from resume_parser import extract_candidate_details

from src.resume_agent.analysis.jd_analyzer import analyze_job_description
from src.resume_agent.evaluation.candidate_evaluator import evaluate_candidate
from src.resume_agent.parsing.pdf_parser import extract_text_from_pdf
from src.resume_agent.security.pii_redactor import redact_personal_information
from src.resume_agent.security.content_security import scan_resume_content


# ============================================================
# 1. PAGE CONFIGURATION
# ============================================================

st.set_page_config(
    page_title="Aurelia | AI Resume Screening",
    page_icon="✦",
    layout="wide",
    initial_sidebar_state="expanded"
)


st.markdown("""
<style>
:root {
    --ivory: #F5F2EA;
    --white: #FFFFFF;
    --emerald: #173D32;
    --emerald-light: #315B49;
    --gold: #B99A61;
    --sage: #E6ECE5;
    --charcoal: #29332E;
    --muted: #788078;
    --border: #E5E1D7;
}

/* Main application */
.stApp {
    background: var(--ivory);
    color: var(--charcoal);
    font-family: "Segoe UI", sans-serif;
}

[data-testid="stHeader"] {
    background: transparent;
}

/* Sidebar background and text contrast */
[data-testid="stSidebar"] {
    background-color: #173D32 !important;
}

[data-testid="stSidebar"] *,
[data-testid="stSidebar"] p,
[data-testid="stSidebar"] span,
[data-testid="stSidebar"] label,
[data-testid="stSidebar"] div,
[data-testid="stSidebar"] h1,
[data-testid="stSidebar"] h2,
[data-testid="stSidebar"] h3,
[data-testid="stSidebar"] [data-testid="stMarkdownContainer"] *,
[data-testid="stSidebar"] [data-testid="stWidgetLabel"] *,
[data-testid="stSidebar"] [data-testid="stRadio"] * {
    color: #FFFFFF !important;
}

/* Sidebar brand caption */
[data-testid="stSidebar"] .brand-caption {
    color: #D7C49B !important;
}

/* Main page headings */
.stApp h1,
.stApp h2,
.stApp h3 {
    color: #173D32 !important;
    font-family: Georgia, serif !important;
    font-weight: 500 !important;
}

.stApp h1 {
    letter-spacing: -1px;
}

.stApp p,
.stApp label {
    color: #29332E;
}

/* Metrics */
[data-testid="stMetric"] {
    background: #FFFFFF;
    border: 1px solid #E5E1D7;
    padding: 19px;
    border-radius: 13px;
}

[data-testid="stMetricLabel"],
[data-testid="stMetricLabel"] * {
    color: #788078 !important;
}

[data-testid="stMetricValue"],
[data-testid="stMetricValue"] * {
    color: #173D32 !important;
}

/* Buttons */
.stButton > button,
.stDownloadButton > button {
    background: #173D32 !important;
    color: #FFFFFF !important;
    border: 1px solid #173D32;
    border-radius: 8px;
    padding: 10px 18px;
    font-weight: 600;
    transition: 0.2s ease;
}

.stButton > button *,
.stDownloadButton > button * {
    color: #FFFFFF !important;
}

.stButton > button:hover,
.stDownloadButton > button:hover {
    background: #315B49 !important;
    color: #FFFFFF !important;
    border-color: #315B49;
}

.stButton > button:disabled {
    background: #A9B5AC !important;
    color: #FFFFFF !important;
}

/* File uploader */
[data-testid="stFileUploader"] {
    background: #FFFFFF;
    border: 1px dashed #AAB9AC;
    border-radius: 12px;
    padding: 12px;
}

[data-testid="stFileUploader"] *,
[data-testid="stFileUploader"] button,
[data-testid="stFileUploader"] small {
    color: #29332E !important;
}

/* Expanders */
[data-testid="stExpander"] {
    background: #FFFFFF;
    border: 1px solid #E5E1D7;
    border-radius: 10px;
}

[data-testid="stExpander"] summary,
[data-testid="stExpander"] summary * {
    color: #29332E !important;
}

/* Data tables */
[data-testid="stDataFrame"] {
    border: 1px solid #E5E1D7;
    border-radius: 10px;
}

/* Text areas and input fields */
[data-testid="stTextArea"] textarea,
[data-testid="stTextInput"] input,
[data-testid="stNumberInput"] input {
    color: #29332E !important;
    background-color: #FFFFFF !important;
    border: 1px solid #B8C5BA !important;
    border-radius: 9px;
}

[data-testid="stTextArea"] label,
[data-testid="stTextInput"] label {
    color: #29332E !important;
}

/* Select boxes */
[data-testid="stSelectbox"] *,
[data-testid="stMultiSelect"] * {
    color: #29332E;
}

/* Alerts */
[data-testid="stAlert"] {
    border-radius: 9px;
}

/* Dividers */
hr {
    border-color: #E5E1D7;
}

/* Overview hero section */
.hero {
    background: linear-gradient(120deg, #173D32 0%, #285442 100%);
    padding: 42px 42px 38px 42px;
    border-radius: 18px;
    margin-bottom: 25px;
    color: #FFFFFF !important;
}

.hero * {
    color: #FFFFFF !important;
}

.hero .hero-kicker {
    color: #D7C49B !important;
    font-size: 12px;
    letter-spacing: 3px;
    text-transform: uppercase;
    font-weight: 600;
}

.hero .hero-title {
    color: #FFFFFF !important;
    font-family: Georgia, serif;
    font-size: 38px;
    line-height: 1.2;
    margin-top: 14px;
    margin-bottom: 12px;
}

.hero .hero-description {
    color: #E2E9E2 !important;
    font-size: 15px;
    line-height: 1.7;
    max-width: 700px;
}

/* Section labels */
.section-kicker {
    color: #A1844F !important;
    font-size: 11px;
    letter-spacing: 2px;
    text-transform: uppercase;
    font-weight: 700;
}

/* White information cards */
.soft-card {
    background: #FFFFFF;
    border: 1px solid #E5E1D7;
    border-radius: 13px;
    padding: 20px;
    min-height: 115px;
}

.soft-card-title {
    color: #173D32 !important;
    font-family: Georgia, serif;
    font-size: 19px;
    margin-bottom: 8px;
}

.soft-card-text {
    color: #788078 !important;
    font-size: 13px;
    line-height: 1.6;
}

.gold-line {
    height: 2px;
    width: 48px;
    background: #B99A61;
    margin: 15px 0;
}

/* Brand */
.brand-name {
    color: #FFFFFF !important;
    font-family: Georgia, serif;
    font-size: 29px;
    letter-spacing: 2px;
}

.brand-caption {
    color: #D7C49B !important;
    font-size: 10px;
    letter-spacing: 2px;
    text-transform: uppercase;
}

/* Notes */
.small-note {
    color: #788078;
    font-size: 12px;
}

/* Footer */
footer {
    visibility: hidden;
}
</style>
""", unsafe_allow_html=True)

# ============================================================
# 2. SESSION STATE
# ============================================================

if "screening_results" not in st.session_state:
    st.session_state["screening_results"] = []

if "screening_job_title" not in st.session_state:
    st.session_state["screening_job_title"] = ""

if "screening_job_description" not in st.session_state:
    st.session_state["screening_job_description"] = ""


# ============================================================
# 3. HELPER FUNCTIONS
# ============================================================

def extract_docx_text(file_bytes):
    """Extract text from DOCX paragraphs and tables."""

    document = Document(io.BytesIO(file_bytes))
    parts = []

    for paragraph in document.paragraphs:
        if paragraph.text.strip():
            parts.append(paragraph.text.strip())

    for table in document.tables:
        for row in table.rows:
            parts.append(
                " | ".join(cell.text.strip() for cell in row.cells)
            )

    return "\n".join(parts)


def extract_uploaded_jd(uploaded_file):
    """Extract job description from PDF, DOCX or TXT."""

    extension = Path(uploaded_file.name).suffix.lower()
    file_bytes = uploaded_file.getvalue()

    if extension == ".txt":
        return file_bytes.decode("utf-8-sig", errors="replace")

    if extension == ".docx":
        return extract_docx_text(file_bytes)

    if extension == ".pdf":
        reader = PdfReader(io.BytesIO(file_bytes))
        return "\n".join(
            page.extract_text() or ""
            for page in reader.pages
        )

    raise ValueError("Unsupported job description file format.")


def extract_pdf_resume(file_bytes):
    """Extract PDF text using the project's PDF parser."""

    with tempfile.NamedTemporaryFile(
        delete=False,
        suffix=".pdf"
    ) as temp_file:
        temp_file.write(file_bytes)
        temp_path = temp_file.name

    try:
        parsed = extract_text_from_pdf(temp_path)

        return (
            parsed["extracted_text"],
            parsed.get("warnings", [])
        )

    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


def extract_resume_text(uploaded_file):
    """Extract resume text from supported formats."""

    extension = Path(uploaded_file.name).suffix.lower()
    file_bytes = uploaded_file.getvalue()

    if extension == ".pdf":
        return extract_pdf_resume(file_bytes)

    if extension == ".docx":
        return extract_docx_text(file_bytes), []

    raise ValueError("Only PDF and DOCX resumes are supported.")


def process_uploaded_resume(uploaded_file, candidate_id, job_analysis):
    """Process one resume through the existing evaluation engine."""

    original_text, parser_warnings = extract_resume_text(uploaded_file)

    if not original_text or not original_text.strip():
        raise ValueError(
            "No readable text found. The PDF may be scanned "
            "or contain no extractable text."
        )

    redaction_result = redact_personal_information(original_text)
    sanitized_text = redaction_result["sanitized_text"]

    report = evaluate_candidate(
        candidate_id=candidate_id,
        original_resume_text=original_text,
        sanitized_resume_text=sanitized_text,
        job_analysis=job_analysis
    )

    report.security_flags.extend(parser_warnings)

    # Check resume text for suspicious instructions and characters.
    security_result = scan_resume_content(original_text)

    if security_result.get("requires_human_review"):
        report.security_flags.append(
            "Content security scan detected "
            f"{security_result.get('total_findings', 0)} suspicious item(s). "
            "Human review is required."
        )

    for finding in security_result.get("findings", []):
        message = finding.get(
            "message", "Suspicious content detected."
        )
        details = (
            finding.get("matched_text")
            or finding.get("character_code")
        )

        if details:
            message += f" Details: {details}"

        report.security_flags.append(message)


    if redaction_result["redaction_count"] > 0:
        report.security_flags.append(
            f"{redaction_result['redaction_count']} personal "
            "information item(s) were redacted. Types: "
            + ", ".join(redaction_result["redaction_types"])
        )

    try:
        profile = extract_candidate_details(original_text)
    except Exception:
        profile = {}

    if not isinstance(profile, dict):
        profile = {}

    return {
        "candidate_id": candidate_id,
        "resume_name": uploaded_file.name,
        "profile": profile,
        "report": report.model_dump(mode="json"),
        "overall_score": report.score.overall_score,
        "status": "Processed",
        "human_review_required": True
    }


def make_failed_result(candidate_id, filename, error):
    return {
        "candidate_id": candidate_id,
        "resume_name": filename,
        "profile": {},
        "report": None,
        "overall_score": 0.0,
        "status": f"Failed: {error}",
        "human_review_required": True
    }


def get_candidate_name(result):
    profile = result.get("profile", {})

    return (
        profile.get("Candidate Name")
        or profile.get("Name")
        or result["candidate_id"]
    )


def get_score_value(score, key):
    """Safely retrieve a score value."""

    value = score.get(key, 0)

    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0


def get_report_csv(results):
    """Create a downloadable CSV report."""

    output = io.StringIO()

    columns = [
        "Rank",
        "Candidate ID",
        "Candidate Name",
        "Resume",
        "Overall Score",
        "Technical Skills Score",
        "Relevant Experience Score",
        "Project Experience Score",
        "Role Alignment Score",
        "Certifications Score",
        "Status",
        "Human Review Required"
    ]

    writer = csv.DictWriter(output, fieldnames=columns)
    writer.writeheader()

    for result in results:
        report = result.get("report") or {}
        score = report.get("score", {})

        writer.writerow({
            "Rank": result.get("rank", ""),
            "Candidate ID": result["candidate_id"],
            "Candidate Name": get_candidate_name(result),
            "Resume": result["resume_name"],
            "Overall Score": result["overall_score"],
            "Technical Skills Score": score.get(
                "technical_skills_score", ""
            ),
            "Relevant Experience Score": score.get(
                "relevant_experience_score", ""
            ),
            "Project Experience Score": score.get(
                "project_experience_score", ""
            ),
            "Role Alignment Score": score.get(
                "role_alignment_score", ""
            ),
            "Certifications Score": score.get(
                "certifications_score", ""
            ),
            "Status": result["status"],
            "Human Review Required": True
        })

    return output.getvalue().encode("utf-8-sig")


def get_full_report(results):
    return {
        "job_title": st.session_state.get(
            "screening_job_title",
            "Not specified"
        ),
        "job_description": st.session_state.get(
            "screening_job_description",
            ""
        ),
        "total_uploaded": len(results),
        "successfully_screened": sum(
            1 for item in results
            if item["status"] == "Processed"
        ),
        "failed": sum(
            1 for item in results
            if item["status"] != "Processed"
        ),
        "candidates": results,
        "human_review_required": True
    }


def render_candidate_report(result):
    """Display one complete candidate report."""

    report = result.get("report")

    if not report:
        st.error("No evaluation report is available.")
        return

    score = report.get("score", {})
    evaluation = report.get("evaluation", {})
    profile = result.get("profile", {})

    st.markdown("#### Candidate Information")
    st.write("**Candidate ID:**", result["candidate_id"])
    st.write("**Resume:**", result["resume_name"])

    for key, value in profile.items():
        if value:
            st.write(f"**{key}:**", value)

    st.divider()

    st.markdown("#### Weighted Score Breakdown")

    score_items = [
        ("Technical Skills", "technical_skills_score"),
        ("Experience", "relevant_experience_score"),
        ("Projects", "project_experience_score"),
        ("Role Alignment", "role_alignment_score"),
        ("Certifications", "certifications_score")
    ]

    columns = st.columns(5)

    for column, (label, key) in zip(columns, score_items):
        column.metric(
            label,
            f"{get_score_value(score, key):.2f}%"
        )

    st.metric(
        "Overall Evidence Score",
        f"{get_score_value(score, 'overall_score'):.2f}%"
    )

    st.caption(
        "This is an evidence-coverage score, not a probability "
        "of job performance or hiring success."
    )

    st.divider()

    # Skill evidence
    st.markdown("#### Technical Skill Evaluation")

    skill_evaluation = evaluation.get("skill_evaluation", {})
    skill_items = skill_evaluation.get("evidence_items", [])

    if skill_items:
        for item in skill_items:
            st.markdown(f"**{item.get('requirement', 'Requirement')}**")
            st.write("Status:", item.get("status", "Not specified"))

            if item.get("exact_quote"):
                st.info(f"Resume evidence: {item['exact_quote']}")

            if item.get("explanation"):
                st.caption(item["explanation"])
    else:
        st.write("No skill evidence items available.")

    # Experience evidence
    st.markdown("#### Experience Evaluation")

    experience_evaluation = evaluation.get(
        "experience_evaluation", {}
    )

    experience_items = experience_evaluation.get(
        "evidence_items", []
    )

    if experience_items:
        for item in experience_items:
            st.markdown(f"**{item.get('requirement', 'Requirement')}**")
            st.write("Status:", item.get("status", "Not specified"))

            if item.get("exact_quote"):
                st.info(item["exact_quote"])

            if item.get("explanation"):
                st.caption(item["explanation"])
    else:
        st.write("No experience evidence items available.")

    # Project and requirement evidence
    st.markdown("#### Project and Requirement Evaluation")

    requirement_evaluation = evaluation.get(
        "requirement_evaluation", {}
    )

    requirement_items = requirement_evaluation.get(
        "evidence_items", []
    )

    if requirement_items:
        for item in requirement_items:
            st.markdown(f"**{item.get('requirement', 'Requirement')}**")
            st.write("Status:", item.get("status", "Not specified"))

            if item.get("exact_quote"):
                st.info(item["exact_quote"])

            if item.get("explanation"):
                st.caption(item["explanation"])
    else:
        st.write("No project or requirement evidence items available.")

    # Interview questions
    st.markdown("#### Suggested Interview Questions")

    questions = evaluation.get("interview_questions", [])

    if questions:
        for question in questions:
            st.write(f"- {question}")
    else:
        st.write("No additional questions generated.")

    # Security flags
    st.markdown("#### Security and Review Information")

    flags = report.get("security_flags", [])

    if flags:
        for flag in flags:
            st.warning(flag)
    else:
        st.write("No parser or redaction flags reported.")

    st.warning(
        "Human recruiter review is required. "
        "This report must not be used as an automatic "
        "hiring or rejection decision."
    )

    individual_report = {
        "candidate_id": result["candidate_id"],
        "resume": result["resume_name"],
        "profile": profile,
        "evaluation_report": report
    }

    report_json = json.dumps(
        individual_report,
        indent=2,
        ensure_ascii=False
    )

    st.download_button(
        "Download Individual Candidate Report",
        data=report_json.encode("utf-8"),
        file_name=f"{result['candidate_id']}_report.json",
        mime="application/json",
        key=f"candidate_download_{result['candidate_id']}"
    )


# ============================================================
# 4. SIDEBAR NAVIGATION
# ============================================================

with st.sidebar:

    st.markdown(
        """
        <div style="padding: 15px 5px 25px 5px;">
            <div class="brand-name">AURELIA</div>
            <div class="brand-caption">Intelligent Recruitment Workspace</div>
        </div>
        """,
        unsafe_allow_html=True
    )

    st.markdown("---")

    page = st.radio(
        "WORKSPACE",
        [
            "Overview",
            "New Screening",
            "Candidates",
            "Compare",
            "Reports"
        ],
        label_visibility="visible"
    )

    st.markdown("---")

    st.caption("EVIDENCE-BASED EVALUATION")
    st.caption("Human-in-the-loop decision support")
    st.markdown("---")
    st.caption("Version 2.0 | Academic Prototype")


# ============================================================
# 5. OVERVIEW PAGE
# ============================================================

if page == "Overview":

    st.markdown(
        """
        <div class="hero">
            <div class="hero-kicker">Intelligent Recruitment Workspace</div>
            <div class="hero-title">
                Better evidence.<br>More informed decisions.
            </div>
            <div class="hero-description">
                A structured resume screening workspace designed
                to help recruiters examine candidate experience,
                job-related skills and supporting evidence.
            </div>
            <div class="gold-line"></div>
            <div style="color:#E2E9E2;font-size:13px;">
                Thoughtful evaluation. Transparent results.
                Human-led recruitment.
            </div>
        </div>
        """,
        unsafe_allow_html=True
    )

    results = st.session_state["screening_results"]

    successful = [
        item for item in results
        if item["status"] == "Processed"
    ]

    failed = [
        item for item in results
        if item["status"] != "Processed"
    ]

    st.markdown('<div class="section-kicker">YOUR WORKSPACE</div>',
                unsafe_allow_html=True)

    st.title("Recruitment Overview")

    c1, c2, c3, c4 = st.columns(4)

    c1.metric("Total Resumes", len(results))
    c2.metric("Successfully Screened", len(successful))
    c3.metric("Failed Files", len(failed))

    average_score = (
        sum(item["overall_score"] for item in successful)
        / len(successful)
        if successful else 0
    )

    c4.metric(
        "Average Evidence Score",
        f"{average_score:.2f}%"
    )

    st.markdown("### Your Screening Workspace")

    cards = st.columns(3)

    card_content = [
        (
            "01  |  NEW SCREENING",
            "Start a new evaluation",
            "Add a job description and upload multiple candidate resumes."
        ),
        (
            "02  |  CANDIDATE REVIEW",
            "Explore candidate evidence",
            "Review ranking, skills, experience and supporting resume quotes."
        ),
        (
            "03  |  REPORTS",
            "Keep your results organised",
            "Export structured candidate reports for recruiter review."
        )
    ]

    for column, (kicker, title, description) in zip(
        cards, card_content
    ):
        with column:
            st.markdown(
                f"""
                <div class="soft-card">
                    <div class="section-kicker">{kicker}</div>
                    <div class="soft-card-title">{title}</div>
                    <div class="soft-card-text">{description}</div>
                </div>
                """,
                unsafe_allow_html=True
            )

    st.markdown("### Recent Screening Activity")

    if successful:
        recent_rows = []

        for item in successful[:5]:
            recent_rows.append({
                "Rank": item.get("rank", "-"),
                "Candidate": get_candidate_name(item),
                "Candidate ID": item["candidate_id"],
                "Resume": item["resume_name"],
                "Evidence Score": f"{item['overall_score']:.2f}%",
                "Review": "Required"
            })

        st.dataframe(
            recent_rows,
            width="stretch",
            hide_index=True
        )

    else:
        st.info(
            "No screening results yet. Open New Screening to begin."
        )

    st.markdown("---")
    st.caption(
        "Aurelia is a decision-support prototype. "
        "All recruitment decisions remain with the human recruiter."
    )


# ============================================================
# 6. NEW SCREENING PAGE
# ============================================================

elif page == "New Screening":

    st.markdown('<div class="section-kicker">WORKSPACE / SCREENING</div>',
                unsafe_allow_html=True)

    st.title("New Screening")
    st.write(
        "Add the job description, upload resumes, and start screening."
    )

    st.markdown("### Step 1: Add the Job Description")

    jd_file = st.file_uploader(
        "Upload a JD file (PDF, DOCX or TXT)",
        type=["pdf", "docx", "txt"],
        key="jd_file"
    )

    job_description_input = st.text_area(
        "Or paste the job description",
        height=190,
        placeholder=(
            "Job Title: Python Developer\n\n"
            "Required Skills: Python, SQL...\n\n"
            "Preferred Skills: Django, Git...\n\n"
            "Responsibilities: ..."
        ),
        key="jd_text"
    )

    job_description = ""

    if jd_file is not None:
        try:
            job_description = extract_uploaded_jd(jd_file)

            if job_description_input.strip():
                st.info(
                    "The uploaded JD will be used. "
                    "Pasted text will be ignored for this screening."
                )

        except Exception as error:
            st.error(f"Could not read the JD file: {error}")

    else:
        job_description = job_description_input

    job_analysis = None

    if job_description.strip():

        try:
            job_analysis = analyze_job_description(job_description)

            st.success("Job description analysed successfully.")

            col1, col2, col3 = st.columns(3)

            col1.metric(
                "Job Title",
                job_analysis.job_title or "Not specified"
            )

            col2.metric(
                "Required Skills",
                len(job_analysis.required_skills)
            )

            col3.metric(
                "Preferred Skills",
                len(job_analysis.preferred_skills)
            )

            with st.expander("Review Extracted Job Requirements"):

                st.markdown("**Required Skills**")

                st.write(
                    ", ".join(
                        item.skill_name
                        for item in job_analysis.required_skills
                    ) or "None detected"
                )

                st.markdown("**Preferred Skills**")

                st.write(
                    ", ".join(
                        item.skill_name
                        for item in job_analysis.preferred_skills
                    ) or "None detected"
                )

                st.markdown("**Minimum Experience**")

                st.write(
                    f"{job_analysis.minimum_experience_years} years"
                    if job_analysis.minimum_experience_years is not None
                    else "Not detected"
                )

                st.markdown("**Education Requirements**")
                st.write(
                    job_analysis.education_requirements or "Not detected"
                )

                st.markdown("**Responsibilities**")
                st.write(
                    job_analysis.responsibilities or "Not detected"
                )

        except Exception as error:
            st.error(f"JD analysis failed: {error}")
            job_analysis = None

    else:
        st.info("Upload or paste a job description to continue.")

    st.divider()

    st.markdown("### Step 2: Upload Resumes")

    uploaded_resumes = st.file_uploader(
        "Select multiple resume files (PDF or DOCX)",
        type=["pdf", "docx"],
        accept_multiple_files=True,
        key="resume_files"
    )

    if uploaded_resumes:
        st.success(
            f"{len(uploaded_resumes)} resume(s) ready for screening."
        )

        with st.expander("View uploaded filenames"):
            for file in uploaded_resumes:
                st.write(f"• {file.name}")

    st.caption(
        "You can select multiple files in one upload. "
        "Practical batch size depends on available memory, "
        "file sizes and hosting limits."
    )

    st.divider()

    st.markdown("### Step 3: Start Screening")

    can_screen = (
        job_analysis is not None
        and uploaded_resumes is not None
        and len(uploaded_resumes) > 0
    )

    if st.button(
        "Start Screening",
        type="primary",
        disabled=not can_screen,
        width="stretch"
    ):

        results = []

        progress = st.progress(0)
        status_message = st.empty()

        total = len(uploaded_resumes)

        for index, uploaded_file in enumerate(uploaded_resumes):

            candidate_id = f"CAND-{index + 1:03d}"

            status_message.write(
                f"Processing {index + 1} of {total}: "
                f"{uploaded_file.name}"
            )

            try:
                result = process_uploaded_resume(
                    uploaded_file,
                    candidate_id,
                    job_analysis
                )

                results.append(result)

            except Exception as error:
                results.append(
                    make_failed_result(
                        candidate_id,
                        uploaded_file.name,
                        str(error)
                    )
                )

            progress.progress((index + 1) / total)

        successful_results = [
            item for item in results
            if item["status"] == "Processed"
        ]

        successful_results.sort(
            key=lambda item: item["overall_score"],
            reverse=True
        )

        for rank, result in enumerate(
            successful_results, start=1
        ):
            result["rank"] = rank

        failed_results = [
            item for item in results
            if item["status"] != "Processed"
        ]

        for result in failed_results:
            result["rank"] = None

        st.session_state["screening_results"] = (
            successful_results + failed_results
        )

        st.session_state["screening_job_title"] = (
            job_analysis.job_title
        )

        st.session_state["screening_job_description"] = (
            job_description
        )

        status_message.success(
            f"Screening completed: "
            f"{len(successful_results)} successful, "
            f"{len(failed_results)} failed."
        )

        st.success(
            "Your results are ready. Open Candidates or Reports "
            "from the sidebar to review them."
        )


# ============================================================
# 7. CANDIDATES PAGE
# ============================================================

elif page == "Candidates":

    st.markdown('<div class="section-kicker">WORKSPACE / CANDIDATES</div>',
                unsafe_allow_html=True)

    st.title("Candidate Review")

    results = st.session_state["screening_results"]

    successful = [
        item for item in results
        if item["status"] == "Processed"
    ]

    failed = [
        item for item in results
        if item["status"] != "Processed"
    ]

    if not results:
        st.info("No screening results available. Start a new screening first.")

    else:

        c1, c2, c3 = st.columns(3)

        c1.metric("Total Uploaded", len(results))
        c2.metric("Successfully Screened", len(successful))
        c3.metric("Failed", len(failed))

        st.caption(
            "Scores indicate evidence coverage against the supplied "
            "job description. They are not hiring probabilities."
        )

        if successful:

            st.markdown("### Candidate Ranking")

            ranking_rows = []

            for result in successful:
                ranking_rows.append({
                    "Rank": result["rank"],
                    "Candidate ID": result["candidate_id"],
                    "Candidate Name": get_candidate_name(result),
                    "Resume": result["resume_name"],
                    "Evidence Score": f"{result['overall_score']:.2f}%",
                    "Human Review": "Required"
                })

            st.dataframe(
                ranking_rows,
                width="stretch",
                hide_index=True
            )

            st.markdown("### Individual Candidate Reports")

            for result in successful:

                with st.expander(
                    f"Rank {result['rank']}  |  "
                    f"{get_candidate_name(result)}  |  "
                    f"{result['overall_score']:.2f}%"
                ):
                    render_candidate_report(result)

        if failed:

            with st.expander("Files that could not be processed"):

                for result in failed:
                    st.error(
                        f"{result['resume_name']}: {result['status']}"
                    )


# ============================================================
# 8. COMPARE PAGE
# ============================================================

elif page == "Compare":

    st.markdown('<div class="section-kicker">WORKSPACE / COMPARISON</div>',
                unsafe_allow_html=True)

    st.title("Candidate Comparison")

    results = st.session_state["screening_results"]

    successful = [
        item for item in results
        if item["status"] == "Processed"
    ]

    if len(successful) < 2:

        st.info(
            "At least two successfully screened candidates "
            "are needed for comparison."
        )

    else:

        candidate_options = {
            (
                f"{item['candidate_id']} — "
                f"{get_candidate_name(item)}"
            ): item["candidate_id"]
            for item in successful
        }

        selected_labels = st.multiselect(
            "Select candidates to compare",
            options=list(candidate_options.keys()),
            max_selections=5
        )

        if len(selected_labels) >= 2:

            selected_ids = [
                candidate_options[label]
                for label in selected_labels
            ]

            comparison_rows = []

            for result in successful:

                if result["candidate_id"] not in selected_ids:
                    continue

                score = result["report"]["score"]

                comparison_rows.append({
                    "Candidate ID": result["candidate_id"],
                    "Candidate Name": get_candidate_name(result),
                    "Overall": score.get("overall_score", 0),
                    "Technical Skills": score.get(
                        "technical_skills_score", 0
                    ),
                    "Experience": score.get(
                        "relevant_experience_score", 0
                    ),
                    "Projects": score.get(
                        "project_experience_score", 0
                    ),
                    "Role Alignment": score.get(
                        "role_alignment_score", 0
                    ),
                    "Certifications": score.get(
                        "certifications_score", 0
                    )
                })

            st.markdown("### Side-by-Side Evaluation")

            st.dataframe(
                comparison_rows,
                width="stretch",
                hide_index=True
            )

            st.caption(
                "Use the detailed candidate reports to inspect "
                "the evidence behind each score."
            )

        else:
            st.info("Select at least two candidates to compare.")


# ============================================================
# 9. REPORTS PAGE
# ============================================================

elif page == "Reports":

    st.markdown('<div class="section-kicker">WORKSPACE / REPORTS</div>',
                unsafe_allow_html=True)

    st.title("Screening Reports")

    results = st.session_state["screening_results"]

    if not results:

        st.info("No reports available. Complete a screening first.")

    else:

        successful = [
            item for item in results
            if item["status"] == "Processed"
        ]

        failed = [
            item for item in results
            if item["status"] != "Processed"
        ]

        c1, c2, c3 = st.columns(3)

        c1.metric("Total Candidates", len(results))
        c2.metric("Processed", len(successful))
        c3.metric("Failed", len(failed))

        st.markdown("### Export Options")

        st.write(
            "Download the results of your latest screening "
            "for further recruiter review."
        )

        st.download_button(
            "Download Complete Screening Report (CSV)",
            data=get_report_csv(results),
            file_name="candidate_screening_report.csv",
            mime="text/csv",
            width="stretch"
        )

        full_report = get_full_report(results)

        st.download_button(
            "Download Complete Structured Report (JSON)",
            data=json.dumps(
                full_report,
                indent=2,
                ensure_ascii=False
            ).encode("utf-8"),
            file_name="complete_screening_report.json",
            mime="application/json",
            width="stretch"
        )

        st.divider()

        st.markdown("### Individual Candidate Reports")

        for result in successful:

            individual_report = {
                "candidate_id": result["candidate_id"],
                "resume": result["resume_name"],
                "profile": result["profile"],
                "evaluation_report": result["report"]
            }

            report_json = json.dumps(
                individual_report,
                indent=2,
                ensure_ascii=False
            )

            st.download_button(
                f"Download {result['candidate_id']} — "
                f"{get_candidate_name(result)}",
                data=report_json.encode("utf-8"),
                file_name=f"{result['candidate_id']}_report.json",
                mime="application/json",
                key=f"report_page_{result['candidate_id']}",
                width="stretch"
            )

        if failed:
            st.markdown("### Processing Errors")

            for result in failed:
                st.error(
                    f"{result['resume_name']}: {result['status']}"
                )

# ============================================================
# 10. FOOTER
# ============================================================

st.markdown("---")

st.markdown(
    """
    <div style="text-align:center;padding:12px 0 20px 0;">
        <div style="font-family:Georgia,serif;color:#173D32;
                    font-size:17px;letter-spacing:2px;">
            AURELIA
        </div>
        <div style="font-size:11px;color:#788078;margin-top:5px;">
            Evidence-based recruitment decision support
        </div>
        <div style="font-size:11px;color:#788078;margin-top:4px;">
            Final recruitment decisions remain the responsibility
            of the human recruiter.
        </div>
    </div>
    """,
    unsafe_allow_html=True
)
