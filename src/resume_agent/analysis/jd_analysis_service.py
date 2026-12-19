from dataclasses import dataclass

from src.resume_agent.analysis.jd_analyzer import analyze_job_description
from src.resume_agent.analysis.gemini_jd_analyzer import (
    analyze_job_description_with_gemini,
)


@dataclass
class JDAnalysisOutcome:
    analysis: object
    gemini_result: object
    method: str
    warning: str


def analyze_job_description_with_fallback(text, selected_engine):
    if selected_engine == "Gemini AI":
        try:
            gemini_result = analyze_job_description_with_gemini(text)

            return JDAnalysisOutcome(
                analysis=gemini_result.analysis,
                gemini_result=gemini_result,
                method="Gemini AI",
                warning="",
            )

        except Exception as gemini_error:
            fallback_analysis = analyze_job_description(text)

            return JDAnalysisOutcome(
                analysis=fallback_analysis,
                gemini_result=None,
                method="Rule-based analyzer (automatic Gemini fallback)",
                warning=(
                    "Gemini analysis was unavailable. "
                    "A rule-based analysis was used instead. "
                    f"Gemini error: {gemini_error}"
                ),
            )

    return JDAnalysisOutcome(
        analysis=analyze_job_description(text),
        gemini_result=None,
        method="Rule-based analyzer (offline)",
        warning="",
    )
