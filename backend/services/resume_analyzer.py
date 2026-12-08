"""Resume text extraction and analysis.

The analyzer works in two modes:
- Local mode (default): a real heuristic ATS review that needs no API key.
- AI mode: used automatically when AI_API_KEY is configured. Any
  OpenAI-compatible provider works (Groq, OpenRouter, Ollama, OpenAI...).
"""

import json
import re

import requests


class ResumeParseError(Exception):
    """Raised when a PDF cannot be read as text."""


SKILL_LIBRARY = [
    "Python", "SQL", "Excel", "Tableau", "Power BI", "R", "Statistics",
    "Machine Learning", "Pandas", "NumPy", "Data Visualization", "ETL",
    "Data Modeling", "Spark", "Airflow", "Java", "JavaScript", "TypeScript",
    "React", "Angular", "Vue", "Node.js", "HTML", "CSS", "REST APIs",
    "GraphQL", "Flask", "Django", "Spring Boot", "Docker", "Kubernetes",
    "AWS", "Azure", "GCP", "Git", "CI/CD", "Linux", "Testing", "Selenium",
    "Playwright", "Jest", "Agile", "Scrum", "Jira", "Communication",
    "Teamwork", "Leadership", "Problem Solving", "Project Management",
    "Figma", "UI Design", "UX Research", "Prototyping", "Accessibility",
    "Terraform", "PostgreSQL", "MySQL", "MongoDB", "Salesforce", "SEO",
    "Marketing", "Kotlin", "Swift", "React Native",
]

ROLE_SKILLS = {
    "General": [
        "Communication", "Teamwork", "Problem Solving", "Git", "SQL",
        "Python", "Project Management",
    ],
    "Data Analyst": [
        "SQL", "Excel", "Python", "Tableau", "Power BI",
        "Data Visualization", "Statistics", "ETL",
    ],
    "Data Engineer": [
        "Python", "SQL", "ETL", "Spark", "Airflow", "Data Modeling",
        "AWS", "Docker",
    ],
    "Data Scientist": [
        "Python", "R", "SQL", "Machine Learning", "Statistics", "Pandas",
        "NumPy", "Data Visualization",
    ],
    "Frontend Developer": [
        "JavaScript", "React", "HTML", "CSS", "TypeScript", "Git",
        "REST APIs", "Testing",
    ],
    "Backend Developer": [
        "Python", "Java", "SQL", "REST APIs", "Docker", "Git", "Testing",
        "AWS",
    ],
    "Full Stack Developer": [
        "JavaScript", "React", "Node.js", "SQL", "REST APIs", "Git",
        "HTML", "CSS",
    ],
    "DevOps Engineer": [
        "Linux", "Docker", "Kubernetes", "AWS", "CI/CD", "Git",
        "Terraform", "Python",
    ],
    "QA Engineer": [
        "Testing", "Selenium", "Playwright", "Java", "Python", "CI/CD",
        "Jira", "SQL",
    ],
    "Product Manager": [
        "Agile", "Scrum", "Jira", "SQL", "Communication", "Leadership",
        "Project Management", "Data Visualization",
    ],
    "UX Designer": [
        "Figma", "UI Design", "UX Research", "Prototyping", "Accessibility",
        "Communication",
    ],
    "Mobile Developer": [
        "Java", "Kotlin", "Swift", "React Native", "REST APIs", "Git",
        "Testing",
    ],
}

ROLE_PATTERNS = [
    (("data analyst", "business analyst"), "Data Analyst"),
    (("data engineer",), "Data Engineer"),
    (("data scientist", "machine learning"), "Data Scientist"),
    (("full stack", "full-stack", "fullstack"), "Full Stack Developer"),
    (("frontend", "front-end", "react developer", "ui developer"), "Frontend Developer"),
    (("backend", "back-end", "api developer"), "Backend Developer"),
    (("devops", "sre", "platform engineer"), "DevOps Engineer"),
    (("qa", "test engineer", "quality assurance", "automation"), "QA Engineer"),
    (("product manager", "product owner"), "Product Manager"),
    (("ux", "ui designer", "designer", "user experience"), "UX Designer"),
    (("mobile", "android", "ios"), "Mobile Developer"),
]


def extract_pdf_text(stream) -> str:
    """Extract plain text from a PDF file stream."""
    try:
        from pypdf import PdfReader

        reader = PdfReader(stream)
        if reader.is_encrypted:
            try:
                reader.decrypt("")
            except Exception as exc:
                raise ResumeParseError(
                    "This PDF is password protected. Remove the password and try again."
                ) from exc

        pages = list(reader.pages)[:30]
        parts = [page.extract_text() or "" for page in pages]
        return "\n".join(parts).strip()
    except ResumeParseError:
        raise
    except Exception as exc:
        raise ResumeParseError(
            "We could not read this PDF. Try re-exporting it as a text-based PDF."
        ) from exc


def analyze_resume(text: str, target_role: str = "", ai_config=None):
    """Return (result, provider, notice)."""
    ai_config = ai_config or {}
    api_key = (ai_config.get("api_key") or "").strip()

    if api_key:
        try:
            ai_result = _analyze_with_ai(text, target_role, ai_config)
            if ai_result:
                return ai_result, "ai", None
            raise ValueError("AI response could not be normalised")
        except Exception:
            return (
                _analyze_locally(text, target_role),
                "local-fallback",
                "The AI service was unavailable, so a local ATS analysis was "
                "generated instead.",
            )

    return _analyze_locally(text, target_role), "local", None


# ---------------------------------------------------------------------------
# Local heuristic analysis
# ---------------------------------------------------------------------------


def match_role(target_role: str) -> str:
    role = (target_role or "").lower()
    for keywords, canonical in ROLE_PATTERNS:
        if any(keyword in role for keyword in keywords):
            return canonical
    return "General"


def detect_skills(text: str) -> list:
    lowered = text.lower()
    found = []
    for skill in SKILL_LIBRARY:
        pattern = r"(?<![a-z0-9])" + re.escape(skill.lower()) + r"(?![a-z0-9])"
        if re.search(pattern, lowered):
            found.append(skill)
    return found


def _run_ats_checks(text: str, word_count: int):
    checks = []
    suggestions = []

    def add(label, passed, ok_detail, fail_detail, suggestion):
        checks.append(
            {
                "label": label,
                "passed": passed,
                "detail": ok_detail if passed else fail_detail,
            }
        )
        if not passed:
            suggestions.append(suggestion)

    has_email = bool(
        re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    )
    add(
        "Professional email",
        has_email,
        "A contact email was found.",
        "No email address was found.",
        "Add a professional email address near the top of your resume.",
    )

    has_phone = bool(re.search(r"(\+?\d[\d\s().-]{7,}\d)", text))
    add(
        "Phone number",
        has_phone,
        "A phone number was found.",
        "No phone number was found.",
        "Add a phone number with the country code.",
    )

    has_links = bool(
        re.search(r"linkedin|github|gitlab|portfolio|behance|dribbble", text, re.I)
    )
    add(
        "Online profile links",
        has_links,
        "Portfolio or professional links were found.",
        "No LinkedIn, GitHub or portfolio link was found.",
        "Add a LinkedIn, GitHub or portfolio link so recruiters can verify your work.",
    )

    has_experience = bool(
        re.search(
            r"(work experience|professional experience|employment|experience)",
            text,
            re.I,
        )
    )
    add(
        "Experience section",
        has_experience,
        "An experience section was found.",
        "No clear experience section was found.",
        "Add a clearly labelled Experience section with role, company and dates.",
    )

    has_education = bool(
        re.search(r"(education|bachelor|master|university|college|degree)", text, re.I)
    )
    add(
        "Education section",
        has_education,
        "Education details were found.",
        "No education details were found.",
        "Add an Education section with your degree, institution and year.",
    )

    has_skills_section = bool(
        re.search(r"(skills|technologies|technical skills|core competencies)", text, re.I)
    )
    add(
        "Skills section",
        has_skills_section,
        "A skills section was found.",
        "No dedicated skills section was found.",
        "Add a short Skills section with the tools and technologies you use.",
    )

    has_bullets = any(
        line.strip().startswith(("•", "-", "*", "▪", "◦", "–"))
        for line in text.splitlines()
    )
    add(
        "Bullet points",
        has_bullets,
        "Content is broken into scannable bullet points.",
        "No bullet points were detected.",
        "Use short bullet points for achievements instead of long paragraphs.",
    )

    has_numbers = bool(re.search(r"(\d+\s?%|\$\s?\d|€\s?\d|£\s?\d)", text))
    add(
        "Measurable achievements",
        has_numbers,
        "Includes numbers, percentages or money.",
        "No measurable results were detected.",
        "Quantify results, for example 'cut reporting time by 30%' or 'managed a $50k budget'.",
    )

    if word_count < 200:
        add(
            "ATS-friendly length",
            False,
            "",
            f"Only {word_count} words were found — this may be too short.",
            "Expand your resume with specific responsibilities and results (aim for 300+ words).",
        )
    elif word_count > 1100:
        add(
            "ATS-friendly length",
            False,
            "",
            f"{word_count} words may be too long for a 1–2 page resume.",
            "Trim older or less relevant experience so the resume stays 1–2 pages.",
        )
    else:
        add(
            "ATS-friendly length",
            True,
            f"{word_count} words — a good length.",
            "",
            "",
        )

    return checks, suggestions


def _analyze_locally(text: str, target_role: str) -> dict:
    role = match_role(target_role)
    role_skills = ROLE_SKILLS[role]
    found = detect_skills(text)
    found_set = set(found)

    relevant = [skill for skill in role_skills if skill in found_set]
    missing = [skill for skill in role_skills if skill not in found_set]

    word_count = len(re.findall(r"\b[\w'-]+\b", text))
    checks, suggestions = _run_ats_checks(text, word_count)
    passed_checks = sum(1 for check in checks if check["passed"])

    ats_part = round((passed_checks / len(checks)) * 70)
    skill_part = (
        round((len(relevant) / len(role_skills)) * 30) if role_skills else 0
    )
    score = max(0, min(100, ats_part + skill_part))

    role_label = target_role.strip() or role
    level = "strong" if score >= 80 else "solid" if score >= 60 else "developing"
    summary = (
        f"This is a {level} resume for {role_label}. "
        f"We found {len(relevant)} of {len(role_skills)} key {role} skills "
        f"and passed {passed_checks} of {len(checks)} ATS checks. "
    )
    if missing:
        summary += f"Focus next on: {', '.join(missing[:3])}."
    else:
        summary += "All key skills for this role were found."

    by_label = {check["label"]: check for check in checks}
    strengths = []
    if relevant:
        strengths.append(f"Relevant skills found: {', '.join(relevant[:6])}.")
    if by_label["Measurable achievements"]["passed"]:
        strengths.append("Uses measurable results such as percentages or money.")
    if by_label["Experience section"]["passed"]:
        strengths.append("Has a clearly labelled experience section.")
    if by_label["Education section"]["passed"]:
        strengths.append("Education details are present.")
    if by_label["Professional email"]["passed"] and by_label["Phone number"]["passed"]:
        strengths.append("Contact details are easy to find.")
    if not strengths:
        strengths.append("The resume text was readable and could be analyzed.")

    if missing:
        suggestions.append(
            f"Add evidence of {', '.join(missing[:4])} through projects, "
            "coursework or work experience."
        )

    seen = set()
    unique_suggestions = []
    for suggestion in suggestions:
        if suggestion not in seen:
            seen.add(suggestion)
            unique_suggestions.append(suggestion)

    if not unique_suggestions:
        unique_suggestions = [
            "Tailor the summary and skills to each specific job description.",
            "Keep the layout single-column and avoid text inside images or tables.",
            "Submit the resume as a text-based PDF so ATS software can read it.",
        ]

    return {
        "ats_score": score,
        "summary": summary,
        "skills_found": found[:24],
        "missing_skills": missing[:8],
        "strengths": strengths[:5],
        "suggestions": unique_suggestions[:7],
        "ats_checks": checks,
    }


# ---------------------------------------------------------------------------
# AI analysis (OpenAI-compatible chat completions)
# ---------------------------------------------------------------------------


def _load_json(content: str):
    content = (content or "").strip()
    if content.startswith("```"):
        content = re.sub(r"^```[a-zA-Z]*\s*", "", content)
        content = re.sub(r"\s*```$", "", content)
    start = content.find("{")
    end = content.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("No JSON object found in the AI response")
    return json.loads(content[start : end + 1])


def _string_list(value, limit=8):
    if not isinstance(value, list):
        return []
    cleaned = []
    for item in value:
        text = str(item).strip()
        if text:
            cleaned.append(text[:180])
    return cleaned[:limit]


def _normalize_ai_result(data):
    if not isinstance(data, dict):
        return None

    try:
        score = int(round(float(data.get("ats_score"))))
    except (TypeError, ValueError):
        return None
    score = max(0, min(100, score))

    summary = str(data.get("summary") or "").strip()[:800]
    if not summary:
        return None

    checks = []
    for item in data.get("ats_checks") or []:
        if not isinstance(item, dict):
            continue
        label = str(item.get("label") or "").strip()[:140]
        if not label:
            continue
        checks.append(
            {
                "label": label,
                "passed": bool(item.get("passed")),
                "detail": str(item.get("detail") or "").strip()[:240],
            }
        )
    if not checks:
        return None

    return {
        "ats_score": score,
        "summary": summary,
        "skills_found": _string_list(data.get("skills_found"), 24),
        "missing_skills": _string_list(data.get("missing_skills"), 8),
        "strengths": _string_list(data.get("strengths"), 6),
        "suggestions": _string_list(data.get("suggestions"), 7),
        "ats_checks": checks[:12],
    }


def call_ai_json(ai_config: dict, system_prompt: str, user_prompt: str) -> dict:
    """Call an OpenAI-compatible chat endpoint and parse the JSON it returns.

    Shared by the resume analyzer and the interview prep generator. Any
    network, HTTP or JSON error is raised so the caller can fall back to the
    local engine.
    """
    base_url = (ai_config.get("base_url") or "").rstrip("/")
    model = ai_config.get("model") or "llama-3.3-70b-versatile"
    timeout = int(ai_config.get("timeout") or 45)

    response = requests.post(
        f"{base_url}/chat/completions",
        headers={
            "Authorization": f"Bearer {ai_config.get('api_key')}",
            "Content-Type": "application/json",
        },
        json={
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.2,
        },
        timeout=timeout,
    )
    response.raise_for_status()
    content = response.json()["choices"][0]["message"]["content"]
    return _load_json(content)


def _analyze_with_ai(text: str, target_role: str, ai_config: dict):
    role_hint = target_role.strip() or "a general professional role"
    prompt = f"""Analyze this resume for {role_hint}.

Return ONLY a valid JSON object with this exact shape:
{{
  "ats_score": <integer 0-100>,
  "summary": "<2-3 sentence honest assessment>",
  "skills_found": ["skill", ...],
  "missing_skills": ["skill", ...],
  "strengths": ["specific strength", ...],
  "suggestions": ["specific improvement", ...],
  "ats_checks": [
    {{"label": "Professional email", "passed": true, "detail": "short note"}}
  ]
}}

Use 3-6 items for each array except ats_checks (6-10 checks covering contact
details, sections, keywords, measurable results, formatting and length).
Never invent experience that is not in the resume. Do not wrap the JSON in
markdown.

Resume text:
\"\"\"
{text[:12000]}
\"\"\""""

    return _normalize_ai_result(
        call_ai_json(
            ai_config,
            "You are an experienced ATS resume reviewer. Be honest, "
            "specific and concise. Return only valid JSON.",
            prompt,
        )
    )
