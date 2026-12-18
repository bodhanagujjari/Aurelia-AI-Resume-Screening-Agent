
import re
from src.resume_agent.schemas import EvidenceDepth


def normalize_text(text: str) -> str:
    """Normalize whitespace and case for quote comparison."""
    return re.sub(r"\s+", " ", text).strip().casefold()


def verify_evidence_quote(
    original_resume: str,
    quote: str
) -> dict:
    """
    Verify whether an evidence quote exists in the original resume.
    """

    if not isinstance(original_resume, str):
        raise TypeError("Original resume must be a string.")

    if not isinstance(quote, str):
        raise TypeError("Quote must be a string.")

    if not quote.strip():
        return {
            "verified": False,
            "status": "Invalid quote",
            "message": "The evidence quote is empty."
        }

    normalized_resume = normalize_text(original_resume)
    normalized_quote = normalize_text(quote)

    if normalized_quote in normalized_resume:
        return {
            "verified": True,
            "status": "Verified",
            "message": "Exact quote found in the resume."
        }

    return {
        "verified": False,
        "status": "Unverified",
        "message": "The quote was not found in the original resume."
    }


def classify_evidence_depth(
    quote: str,
    applied_action_words: list[str] | None = None
) -> EvidenceDepth:
    """
    Classify evidence based on whether the quote describes
    an applied action rather than merely mentioning a keyword.
    """

    if applied_action_words is None:
        applied_action_words = [
            "developed",
            "implemented",
            "built",
            "designed",
            "created",
            "deployed",
            "integrated",
            "managed",
            "tested",
            "automated",
            "optimized",
            "maintained"
        ]

    normalized_quote = quote.casefold()

    for action in applied_action_words:
        if re.search(
            rf"\b{re.escape(action.casefold())}\b",
            normalized_quote
        ):
            return EvidenceDepth.APPLIED

    return EvidenceDepth.KEYWORD_ONLY


if __name__ == "__main__":
    resume = """
    Developed a Python application for resume screening.
    Skills: Python, SQL, HTML and CSS.
    """

    valid_quote = "Developed a Python application for resume screening."
    invalid_quote = "Expert in machine learning and cloud computing."

    print("VALID QUOTE TEST:")
    print(verify_evidence_quote(resume, valid_quote))

    print("\nINVALID QUOTE TEST:")
    print(verify_evidence_quote(resume, invalid_quote))

    print("\nEVIDENCE DEPTH TEST:")
    print(classify_evidence_depth(valid_quote).value)
    print(classify_evidence_depth("Skills: Python, SQL").value)
