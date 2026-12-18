
import re


def redact_personal_information(text: str) -> dict:
    """
    Redact common personal identifiers from resume text.

    Returns sanitized text, redaction count, and redaction types.
    """

    if not isinstance(text, str):
        raise TypeError("Input must be a string.")

    sanitized_text = text
    redaction_count = 0
    redaction_types = []

    patterns = [
        (
            "Email",
            r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b",
            "[EMAIL REDACTED]"
        ),
        (
            "URL",
            r"https?://\S+|www\.\S+",
            "[URL REDACTED]"
        ),
        (
            "Phone",
            r"(?<!\w)(?:\+?\d[\d\s().-]{7,}\d)(?!\w)",
            "[PHONE REDACTED]"
        ),
        (
            "Gendered pronoun",
            r"\b(he|she|him|her|his|hers)\b",
            "[PRONOUN REDACTED]"
        ),
        (
            "Graduation year",
            r"\b(?:graduation year|graduated in|year of graduation)\s*[:\-]?\s*(?:19|20)\d{2}\b",
            "[GRADUATION YEAR REDACTED]"
        ),
    ]

    for label, pattern, replacement in patterns:
        sanitized_text, count = re.subn(
            pattern,
            replacement,
            sanitized_text,
            flags=re.IGNORECASE
        )

        if count > 0:
            redaction_count += count
            redaction_types.append(label)

    return {
        "sanitized_text": sanitized_text,
        "redaction_count": redaction_count,
        "redaction_types": redaction_types
    }


if __name__ == "__main__":
    sample_resume = """
    Name: Rahul
    Email: rahul@example.com
    Phone: +91 9876543210
    He graduated in 2024.
    Portfolio: https://example.com
    """

    result = redact_personal_information(sample_resume)

    print("SANITIZED RESUME:")
    print(result["sanitized_text"])
    print("\nREDACTION COUNT:", result["redaction_count"])
    print("REDACTION TYPES:", result["redaction_types"])
