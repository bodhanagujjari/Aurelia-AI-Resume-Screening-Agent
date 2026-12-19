\# Aurelia – AI Resume Screening Agent



Aurelia is a recruiter-assistance application that screens multiple resumes against a job description and generates evidence-based candidate reports.



\## Features

\- Multiple PDF and DOCX resume uploads.

\- Gemini AI and rule-based job description analysis.

\- Automatic fallback when Gemini is unavailable.

\- Technical skills, experience, project, role alignment, and certification evaluation.

\- Evidence extraction and requirement gap analysis.

\- Weighted candidate scoring and candidate comparison.

\- Downloadable screening reports.

\- Selected personal-information redaction and suspicious-content detection.

\- Human review for all recruitment decisions.



\## Technology Stack

Python, Streamlit, Pydantic, PyPDF, python-docx, Google Gemini API, python-dotenv, ReportLab.



\## Scoring Weights



| Category | Weight |

|---|---:|

| Technical skills | 40% |

| Relevant experience | 25% |

| Project relevance | 15% |

| Role alignment | 15% |

| Certifications | 5% |

| Total | 100% |



\## Setup



Install dependencies:



```powershell

python -m venv venv

.\\venv\\Scripts\\python.exe -m pip install -r requirements.txt

```



Configure Gemini optionally by copying `.env.example` to `.env` and adding your private API key. Never commit `.env` to GitHub.



\## Run



```powershell

.\\venv\\Scripts\\python.exe -m streamlit run app.py

```



\## Run Tests



```powershell

.\\venv\\Scripts\\python.exe -m unittest discover -s tests -v

```



\## Responsible AI and Limitations



Aurelia is a decision-support prototype, not an automated hiring or rejection system. Recruiters make all final decisions.



Scores are heuristic evidence-coverage indicators, not hiring probabilities or predictions of job performance. "Not evidenced" does not mean a candidate lacks a skill. Evidence verification checks whether a quotation appears in the original resume; it does not prove the claim is true. Certifications and employment claims are not independently authenticated. Keyword-based matching may miss relevant context. Selected PII redaction is not complete anonymization.

