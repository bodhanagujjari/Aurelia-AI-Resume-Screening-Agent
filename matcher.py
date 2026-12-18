
import re
import math
from collections import Counter

from resume_parser import extract_skills


# ==========================================
# 1. TEXT SIMILARITY SCORE
# ==========================================

STOP_WORDS = {
    "the", "a", "an", "and", "or", "is", "are",
    "in", "on", "at", "to", "for", "of", "with",
    "by", "as", "this", "that", "will", "be",
    "we", "you", "your", "our", "from"
}


def tokenize(text):

    words = re.findall(
        r"\b[a-zA-Z0-9+#.]+\b",
        text.lower()
    )

    return [
        word for word in words
        if word not in STOP_WORDS
    ]


def calculate_match_score(resume_text, job_description):

    resume_words = tokenize(resume_text)
    job_words = tokenize(job_description)

    if not resume_words or not job_words:
        return 0.0

    documents = [resume_words, job_words]

    vocabulary = set(resume_words) | set(job_words)

    idf = {}

    for word in vocabulary:

        document_frequency = sum(
            1 for doc in documents
            if word in doc
        )

        idf[word] = math.log(
            (len(documents) + 1) /
            (document_frequency + 1)
        ) + 1

    def create_vector(words):

        counts = Counter(words)
        total = len(words)

        return {
            word: (counts[word] / total) * idf[word]
            for word in vocabulary
        }

    resume_vector = create_vector(resume_words)
    job_vector = create_vector(job_words)

    dot_product = sum(
        resume_vector[word] * job_vector[word]
        for word in vocabulary
    )

    resume_magnitude = math.sqrt(
        sum(value ** 2 for value in resume_vector.values())
    )

    job_magnitude = math.sqrt(
        sum(value ** 2 for value in job_vector.values())
    )

    if resume_magnitude == 0 or job_magnitude == 0:
        return 0.0

    similarity = dot_product / (
        resume_magnitude * job_magnitude
    )

    return round(similarity * 100, 2)


# ==========================================
# 2. EXPLAINABLE CANDIDATE MATCHING
# ==========================================

def compare_candidate_to_job(resume_text, job_analysis):

    candidate_skills = extract_skills(resume_text)

    candidate_skills_lower = {
        skill.lower() for skill in candidate_skills
    }

    required = job_analysis.get(
        "Required Skills", []
    )

    preferred = job_analysis.get(
        "Preferred Skills", []
    )

    matched_required = [
        skill for skill in required
        if skill.lower() in candidate_skills_lower
    ]

    missing_required = [
        skill for skill in required
        if skill.lower() not in candidate_skills_lower
    ]

    matched_preferred = [
        skill for skill in preferred
        if skill.lower() in candidate_skills_lower
    ]

    missing_preferred = [
        skill for skill in preferred
        if skill.lower() not in candidate_skills_lower
    ]

    required_coverage = (
        len(matched_required) / len(required) * 100
        if required else None
    )

    preferred_coverage = (
        len(matched_preferred) / len(preferred) * 100
        if preferred else None
    )

    if required and preferred:

        score = (
            required_coverage * 0.80
            + preferred_coverage * 0.20
        )

    elif required:

        score = required_coverage

    elif preferred:

        score = preferred_coverage

    else:

        score = None

    return {

        "Candidate Skills": candidate_skills,

        "Matched Required Skills": matched_required,

        "Missing Required Skills": missing_required,

        "Matched Preferred Skills": matched_preferred,

        "Missing Preferred Skills": missing_preferred,

        "Required Skills Coverage": (
            round(required_coverage, 2)
            if required_coverage is not None
            else "Not available"
        ),

        "Preferred Skills Coverage": (
            round(preferred_coverage, 2)
            if preferred_coverage is not None
            else "Not available"
        ),

        "Explainable Match Score": (
            round(score, 2)
            if score is not None
            else "Not available"
        )
    }
