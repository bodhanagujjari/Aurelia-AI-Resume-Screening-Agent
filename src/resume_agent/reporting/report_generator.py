import io
from xml.sax.saxutils import escape

from docx import Document
from docx.shared import Inches, Pt, RGBColor

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, KeepTogether
)


WEIGHTS = [
    ("Technical skills", "40%"),
    ("Relevant experience", "25%"),
    ("Project experience", "15%"),
    ("Role alignment", "15%"),
    ("Certifications", "5%"),
]

STATUS_MEANINGS = {
    "Evidenced": "Supporting information was identified in the resume.",
    "Limited evidence": "Some relevant information was found, but it is insufficient or unclear.",
    "Not evidenced": "Supporting information was not identified. This does not necessarily mean the candidate lacks the skill or experience.",
}


def _safe(value):
    if value is None:
        return ""
    if isinstance(value, (dict, list)):
        return str(value)
    return str(value)


def _candidate_name(result):
    profile = result.get("profile") or {}
    return (
        profile.get("name")
        or profile.get("candidate_name")
        or result.get("candidate_name")
        or result.get("candidate_id", "Candidate")
    )


def _score_data(result):
    report = result.get("report") or {}
    score = report.get("score") or {}
    return score


def _score_rows(result):
    score = _score_data(result)
    keys = [
        ("Technical skills", "technical_skills_score"),
        ("Relevant experience", "relevant_experience_score"),
        ("Project experience", "project_experience_score"),
        ("Role alignment", "role_alignment_score"),
        ("Certifications", "certifications_score"),
    ]
    rows = [["Scoring category", "Score"]]
    for label, key in keys:
        value = score.get(key)
        rows.append([label, f"{value}/100" if value is not None else "Not available"])
    overall = score.get("overall_score", result.get("overall_score"))
    rows.append(["Overall evidence-coverage score", f"{overall}/100" if overall is not None else "Not available"])
    return rows


def _evidence_sections(result):
    report = result.get("report") or {}
    evaluation = report.get("evaluation") or {}
    sections = [
        ("Skill evaluation", "skill_evaluation"),
        ("Experience evaluation", "experience_evaluation"),
        ("Project and requirement evaluation", "requirement_evaluation"),
    ]
    output = []
    for title, key in sections:
        section = evaluation.get(key) or {}
        items = section.get("evidence_items") or []
        if items:
            output.append((title, items))
    return output


def _questions(result):
    report = result.get("report") or {}
    evaluation = report.get("evaluation") or {}
    return evaluation.get("interview_questions") or []


def _security_flags(result):
    report = result.get("report") or {}
    return report.get("security_flags") or []


def _pdf_styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        name="ReportTitle", parent=styles["Title"],
        fontSize=19, leading=23, alignment=TA_CENTER,
        textColor=colors.HexColor("#24364B"), spaceAfter=8
    ))
    styles.add(ParagraphStyle(
        name="SectionHeading", parent=styles["Heading2"],
        fontSize=12, leading=15, textColor=colors.HexColor("#24364B"),
        spaceBefore=12, spaceAfter=6
    ))
    styles.add(ParagraphStyle(
        name="SmallText", parent=styles["BodyText"],
        fontSize=8, leading=11, spaceAfter=3
    ))
    styles.add(ParagraphStyle(
        name="BodyCompact", parent=styles["BodyText"],
        fontSize=9, leading=13, spaceAfter=5
    ))
    return styles


def _pdf_table(data, widths=None):
    table = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#24364B")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("LEADING", (0, 0), (-1, -1), 10),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D6DCE4")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F4F6F8")]),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return table


def _pdf_evidence(story, result, styles):
    for title, items in _evidence_sections(result):
        story.append(Paragraph(escape(title), styles["SectionHeading"]))
        rows = [["Requirement", "Status", "Evidence / explanation"]]
        for item in items:
            requirement = escape(_safe(item.get("requirement")) or "Not specified")
            status = escape(_safe(item.get("status")) or "Not specified")
            quote = _safe(item.get("exact_quote"))
            explanation = _safe(item.get("explanation"))
            depth = _safe(item.get("evidence_depth"))
            details = []
            if quote:
                details.append("<b>Resume quote:</b> " + escape(quote))
            if explanation:
                details.append("<b>Explanation:</b> " + escape(explanation))
            if depth:
                details.append("<b>Evidence depth:</b> " + escape(depth))
            rows.append([
                Paragraph(requirement, styles["SmallText"]),
                Paragraph(status, styles["SmallText"]),
                Paragraph("<br/>".join(details) or "No additional details available.", styles["SmallText"]),
            ])
        story.append(_pdf_table(rows, [43 * mm, 28 * mm, 112 * mm]))


def _make_pdf(title, story):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        rightMargin=16 * mm, leftMargin=16 * mm,
        topMargin=16 * mm, bottomMargin=16 * mm,
        title=title
    )
    doc.build(story)
    return buffer.getvalue()


def generate_candidate_pdf(result, job_title="Not specified"):
    styles = _pdf_styles()
    story = [
        Paragraph("AURELIA", styles["ReportTitle"]),
        Paragraph("Individual Candidate Evaluation Report", styles["Heading2"]),
        Spacer(1, 8),
    ]

    info = [
        ["Candidate ID", _safe(result.get("candidate_id"))],
        ["Candidate name", _candidate_name(result)],
        ["Resume file", _safe(result.get("resume_name"))],
        ["Job role", _safe(job_title)],
        ["Processing status", _safe(result.get("status"))],
        ["Rank", _safe(result.get("rank")) or "Not assigned"],
    ]
    story.append(_pdf_table([["Candidate information", "Details"]] + info, [55 * mm, 128 * mm]))

    story.append(Paragraph("Score breakdown", styles["SectionHeading"]))
    story.append(_pdf_table(_score_rows(result), [100 * mm, 83 * mm]))

    story.append(Paragraph("How to interpret this score", styles["SectionHeading"]))
    story.append(Paragraph(
        "The overall score is an evidence-coverage indicator against the supplied job description. "
        "It is not a probability of job performance, hiring success, or a hiring recommendation.",
        styles["BodyCompact"]
    ))

    _pdf_evidence(story, result, styles)

    questions = _questions(result)
    if questions:
        story.append(Paragraph("Suggested interview questions for human review", styles["SectionHeading"]))
        for index, question in enumerate(questions, 1):
            if isinstance(question, dict):
                question = question.get("question") or question.get("text") or str(question)
            story.append(Paragraph(f"{index}. {escape(_safe(question))}", styles["BodyCompact"]))

    flags = _security_flags(result)
    story.append(Paragraph("Security review", styles["SectionHeading"]))
    if flags:
        for flag in flags:
            story.append(Paragraph("• " + escape(_safe(flag)), styles["BodyCompact"]))
    else:
        story.append(Paragraph("No security flags were recorded in the available evaluation data.", styles["BodyCompact"]))

    story.append(Paragraph("Evidence status definitions", styles["SectionHeading"]))
    for status, meaning in STATUS_MEANINGS.items():
        story.append(Paragraph(f"<b>{escape(status)}:</b> {escape(meaning)}", styles["SmallText"]))

    story.append(Spacer(1, 10))
    story.append(Paragraph(
        "<b>Human review required.</b> Aurelia is a decision-support tool. "
        "Recruiters must independently review the resume and supporting evidence. "
        "This report must not be used as an automatic hiring or rejection decision.",
        styles["BodyCompact"]
    ))
    return _make_pdf("Aurelia Individual Candidate Report", story)


def generate_screening_pdf(full_report):
    styles = _pdf_styles()
    candidates = full_report.get("candidates") or []
    successful = [c for c in candidates if c.get("status") == "Processed"]
    failed = [c for c in candidates if c.get("status") != "Processed"]

    story = [
        Paragraph("AURELIA", styles["ReportTitle"]),
        Paragraph("Complete Screening Report", styles["Heading2"]),
        Spacer(1, 8),
    ]

    summary = [
        ["Job title", _safe(full_report.get("job_title")) or "Not specified"],
        ["Total uploaded", str(full_report.get("total_uploaded", len(candidates)))],
        ["Successfully screened", str(full_report.get("successfully_screened", len(successful)))],
        ["Failed processing", str(full_report.get("failed", len(failed)))],
        ["Human review required", "Yes"],
    ]
    story.append(_pdf_table([["Screening summary", "Details"]] + summary, [65 * mm, 118 * mm]))

    jd = _safe(full_report.get("job_description"))
    if jd:
        story.append(Paragraph("Job description used", styles["SectionHeading"]))
        story.append(Paragraph(escape(jd).replace("\n", "<br/>"), styles["SmallText"]))

    story.append(Paragraph("Candidate overview", styles["SectionHeading"]))
    rows = [["Rank", "Candidate ID", "Candidate name", "Score", "Status"]]
    for candidate in candidates:
        score = candidate.get("overall_score")
        if score is None:
            score = _score_data(candidate).get("overall_score", "N/A")
        rows.append([
            _safe(candidate.get("rank")) or "—",
            _safe(candidate.get("candidate_id")),
            _candidate_name(candidate),
            _safe(score),
            _safe(candidate.get("status")),
        ])
    story.append(_pdf_table(rows, [15 * mm, 32 * mm, 54 * mm, 25 * mm, 57 * mm]))

    story.append(Paragraph("Scoring methodology", styles["SectionHeading"]))
    story.append(_pdf_table([["Category", "Weight"]] + [list(item) for item in WEIGHTS], [120 * mm, 63 * mm]))
    story.append(Paragraph(
        "The overall score represents evidence coverage against the supplied job description. "
        "It is not a hiring probability or a prediction of future job performance.",
        styles["BodyCompact"]
    ))

    story.append(Paragraph("Evidence status definitions", styles["SectionHeading"]))
    for status, meaning in STATUS_MEANINGS.items():
        story.append(Paragraph(f"<b>{escape(status)}:</b> {escape(meaning)}", styles["SmallText"]))

    if failed:
        story.append(Paragraph("Processing errors", styles["SectionHeading"]))
        for candidate in failed:
            story.append(Paragraph(
                f"{escape(_safe(candidate.get('resume_name')))}: "
                f"{escape(_safe(candidate.get('status')))}",
                styles["BodyCompact"]
            ))

    story.append(PageBreak())
    for index, candidate in enumerate(successful):
        story.append(Paragraph(
            f"Candidate evaluation: {escape(_candidate_name(candidate))}",
            styles["SectionHeading"]
        ))
        story.append(Paragraph(
            f"Candidate ID: {escape(_safe(candidate.get('candidate_id')))} | "
            f"Resume: {escape(_safe(candidate.get('resume_name')))}",
            styles["SmallText"]
        ))
        story.append(_pdf_table(_score_rows(candidate), [100 * mm, 83 * mm]))
        _pdf_evidence(story, candidate, styles)

        flags = _security_flags(candidate)
        if flags:
            story.append(Paragraph("Security flags", styles["SectionHeading"]))
            for flag in flags:
                story.append(Paragraph("• " + escape(_safe(flag)), styles["SmallText"]))

        if index < len(successful) - 1:
            story.append(PageBreak())

    story.append(Spacer(1, 12))
    story.append(Paragraph(
        "<b>Mandatory human review:</b> This report supports recruiter assessment only. "
        "It does not make or recommend automatic hiring or rejection decisions. "
        "Recruiters should verify the original resumes and evidence before making decisions.",
        styles["BodyCompact"]
    ))
    return _make_pdf("Aurelia Complete Screening Report", story)


def _docx_heading(document, text, level=1):
    document.add_heading(text, level=level)


def _docx_score_table(document, result):
    table = document.add_table(rows=0, cols=2)
    table.style = "Light Shading Accent 1"
    for row in _score_rows(result):
        cells = table.add_row().cells
        cells[0].text = _safe(row[0])
        cells[1].text = _safe(row[1])


def _docx_evidence(document, result):
    for title, items in _evidence_sections(result):
        _docx_heading(document, title, 2)
        table = document.add_table(rows=1, cols=3)
        table.style = "Light Shading Accent 1"
        headers = ["Requirement", "Status", "Evidence / explanation"]
        for cell, heading in zip(table.rows[0].cells, headers):
            cell.text = heading

        for item in items:
            cells = table.add_row().cells
            cells[0].text = _safe(item.get("requirement")) or "Not specified"
            cells[1].text = _safe(item.get("status")) or "Not specified"
            details = []
            if item.get("exact_quote"):
                details.append("Resume quote: " + _safe(item.get("exact_quote")))
            if item.get("explanation"):
                details.append("Explanation: " + _safe(item.get("explanation")))
            if item.get("evidence_depth"):
                details.append("Evidence depth: " + _safe(item.get("evidence_depth")))
            cells[2].text = "\n".join(details) or "No additional details available."


def _docx_common_footer(document):
    _docx_heading(document, "Evidence status definitions", 2)
    for status, meaning in STATUS_MEANINGS.items():
        document.add_paragraph(f"{status}: {meaning}")

    paragraph = document.add_paragraph()
    run = paragraph.add_run(
        "HUMAN REVIEW REQUIRED. Aurelia supports recruiter assessment; "
        "it does not make automatic hiring or rejection decisions. "
        "The score is an evidence-coverage indicator, not a hiring probability."
    )
    run.bold = True
    run.font.color.rgb = RGBColor(160, 55, 45)


def generate_candidate_docx(result, job_title="Not specified"):
    document = Document()
    document.add_heading("AURELIA", 0)
    document.add_heading("Individual Candidate Evaluation Report", 1)

    for label, value in [
        ("Candidate ID", result.get("candidate_id")),
        ("Candidate name", _candidate_name(result)),
        ("Resume file", result.get("resume_name")),
        ("Job role", job_title),
        ("Processing status", result.get("status")),
        ("Rank", result.get("rank", "Not assigned")),
    ]:
        document.add_paragraph(f"{label}: {_safe(value)}")

    _docx_heading(document, "Score breakdown", 2)
    _docx_score_table(document, result)
    _docx_evidence(document, result)

    questions = _questions(result)
    if questions:
        _docx_heading(document, "Suggested interview questions for human review", 2)
        for question in questions:
            if isinstance(question, dict):
                question = question.get("question") or question.get("text") or str(question)
            document.add_paragraph(_safe(question), style="List Number")

    flags = _security_flags(result)
    _docx_heading(document, "Security review", 2)
    if flags:
        for flag in flags:
            document.add_paragraph(_safe(flag), style="List Bullet")
    else:
        document.add_paragraph("No security flags were recorded in the available evaluation data.")

    _docx_common_footer(document)
    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def generate_screening_docx(full_report):
    document = Document()
    document.add_heading("AURELIA", 0)
    document.add_heading("Complete Screening Report", 1)

    candidates = full_report.get("candidates") or []
    summary = [
        ("Job title", full_report.get("job_title", "Not specified")),
        ("Total uploaded", full_report.get("total_uploaded", len(candidates))),
        ("Successfully screened", full_report.get("successfully_screened", 0)),
        ("Failed processing", full_report.get("failed", 0)),
        ("Human review required", "Yes"),
    ]
    for label, value in summary:
        document.add_paragraph(f"{label}: {_safe(value)}")

    jd = full_report.get("job_description")
    if jd:
        _docx_heading(document, "Job description used", 2)
        document.add_paragraph(_safe(jd))

    _docx_heading(document, "Candidate overview", 2)
    table = document.add_table(rows=1, cols=5)
    table.style = "Light Shading Accent 1"
    headers = ["Rank", "Candidate ID", "Candidate name", "Score", "Status"]
    for cell, heading in zip(table.rows[0].cells, headers):
        cell.text = heading

    for candidate in candidates:
        score = candidate.get("overall_score")
        if score is None:
            score = _score_data(candidate).get("overall_score", "N/A")
        values = [
            candidate.get("rank", ""),
            candidate.get("candidate_id", ""),
            _candidate_name(candidate),
            score,
            candidate.get("status", ""),
        ]
        for cell, value in zip(table.add_row().cells, values):
            cell.text = _safe(value)

    _docx_heading(document, "Scoring methodology", 2)
    for category, weight in WEIGHTS:
        document.add_paragraph(f"{category}: {weight}", style="List Bullet")

    successful = [c for c in candidates if c.get("status") == "Processed"]
    for candidate in successful:
        document.add_page_break()
        document.add_heading(f"Candidate evaluation: {_candidate_name(candidate)}", 1)
        document.add_paragraph(f"Candidate ID: {_safe(candidate.get('candidate_id'))}")
        document.add_paragraph(f"Resume: {_safe(candidate.get('resume_name'))}")
        _docx_score_table(document, candidate)
        _docx_evidence(document, candidate)

        flags = _security_flags(candidate)
        if flags:
            _docx_heading(document, "Security flags", 2)
            for flag in flags:
                document.add_paragraph(_safe(flag), style="List Bullet")

    failed = [c for c in candidates if c.get("status") != "Processed"]
    if failed:
        document.add_page_break()
        _docx_heading(document, "Processing errors", 1)
        for candidate in failed:
            document.add_paragraph(
                f"{_safe(candidate.get('resume_name'))}: {_safe(candidate.get('status'))}",
                style="List Bullet"
            )

    _docx_common_footer(document)
    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()
