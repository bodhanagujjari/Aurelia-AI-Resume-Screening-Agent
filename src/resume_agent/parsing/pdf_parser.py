
from pathlib import Path
from pypdf import PdfReader


def extract_text_from_pdf(pdf_path: str) -> dict:
    """
    Extract readable text from a PDF resume.

    Returns:
        A dictionary containing extracted text,
        page count, and extraction warnings.
    """

    file_path = Path(pdf_path)

    # Check whether the file exists
    if not file_path.exists():
        raise FileNotFoundError(
            f"PDF file not found: {pdf_path}"
        )

    # Check the file extension
    if file_path.suffix.lower() != ".pdf":
        raise ValueError("Only PDF files are supported.")

    reader = PdfReader(str(file_path))

    # Reject encrypted PDFs for now
    if reader.is_encrypted:
        raise ValueError(
            "This PDF is encrypted. Please provide an unlocked PDF."
        )

    extracted_pages = []
    warnings = []

    # Extract text page by page
    for page_number, page in enumerate(reader.pages, start=1):

        try:
            page_text = page.extract_text() or ""

            if not page_text.strip():
                warnings.append(
                    f"Page {page_number}: No readable text found."
                )

            extracted_pages.append(page_text)

        except Exception as error:
            warnings.append(
                f"Page {page_number}: Extraction failed: {error}"
            )
            extracted_pages.append("")

    full_text = "\n\n".join(extracted_pages)

    if not full_text.strip():
        warnings.append(
            "No readable text was extracted. "
            "The PDF may contain scanned images."
        )

    return {
        "file_name": file_path.name,
        "page_count": len(reader.pages),
        "extracted_text": full_text,
        "warnings": warnings
    }


if __name__ == "__main__":
    print("PDF Parser module loaded successfully.")
