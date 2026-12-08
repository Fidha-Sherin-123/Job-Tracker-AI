"""Interview preparation question generation.

Works in two modes:
- Local mode (default): a curated question bank per role family, plus
  questions built from the skills mentioned in the job description. No API key.
- AI mode: used automatically when AI_API_KEY is configured. Any
  OpenAI-compatible provider works (Groq, OpenRouter, Ollama, OpenAI...).

Every question includes answer guidance. Guidance is generic interview advice,
never invented personal experience.
"""

from services.resume_analyzer import (
    ROLE_SKILLS,
    call_ai_json,
    detect_skills,
    match_role,
)

CATEGORIES = ("Technical", "Behavioural", "Role fit", "Problem solving")

STAR_HINT = (
    "Use the STAR method: Situation, Task, Action, Result. Pick a real example, "
    "explain what you personally did, and finish with a measurable outcome."
)

ROLE_QUESTIONS = {
    "Data Analyst": [
        (
            "How do you approach a dataset you have never seen before?",
            "Start with the business question, then profile the data: row counts, "
            "types, missing values, duplicates and outliers. Validate assumptions "
            "with the data owner, document your cleaning steps, and only then "
            "build the analysis. Mention how you double-check key numbers.",
        ),
        (
            "Explain the difference between a JOIN and a UNION in SQL.",
            "JOIN combines columns from related tables side by side using a key. "
            "UNION stacks rows from two queries with matching column structures. "
            "Mention INNER vs LEFT joins and that UNION removes duplicates while "
            "UNION ALL keeps them.",
        ),
        (
            "A key metric dropped 20% week over week. How do you investigate?",
            "Check data quality first (tracking, pipeline, definition changes), "
            "then segment by channel, device, geography and cohort to locate the "
            "drop. Compare with seasonality and prior periods, form hypotheses, "
            "and confirm with the people closest to the metric.",
        ),
        (
            "When would you use a bar chart instead of a line chart?",
            "Bar charts compare categories at a point in time; line charts show "
            "change over time. Explain that you choose the chart that makes the "
            "comparison obvious and keep axes honest and labelled.",
        ),
        (
            "How do you make a dashboard trustworthy for stakeholders?",
            "Agree definitions up front, show data freshness, validate against a "
            "source of truth, add tests or reconciliations, and document owners. "
            "Mention soliciting feedback after launch to catch misunderstandings.",
        ),
    ],
    "Data Engineer": [
        (
            "Design a pipeline that loads daily CSV files into a warehouse. What checks do you add?",
            "Cover ingestion, schema validation, deduplication, idempotent loads, "
            "logging and alerting. Explain how you handle bad rows (quarantine, "
            "retry) and how you make reruns safe without duplicating data.",
        ),
        (
            "What is the difference between batch and streaming processing?",
            "Batch processes bounded data on a schedule; streaming processes "
            "unbounded events continuously with low latency. Discuss trade-offs "
            "in complexity, cost and how late or out-of-order events are handled.",
        ),
        (
            "How do you handle late-arriving or duplicate records?",
            "Use event timestamps and watermarks, upserts keyed on a stable id, "
            "and idempotent writes. Quarantine suspicious rows and monitor "
            "duplicate rates so the problem is visible.",
        ),
        (
            "Explain idempotency and why it matters in pipelines.",
            "Running the same job twice should produce the same result. Describe "
            "merge/upsert keys, partitioned overwrites and checkpointing so a "
            "retry after a failure does not double-count data.",
        ),
        (
            "How do you monitor a pipeline and alert on failures?",
            "Track freshness, row counts, schema drift and runtime, alert on "
            "thresholds, and include runbooks. Mention distinguishing noisy "
            "alerts from actionable ones.",
        ),
    ],
    "Data Scientist": [
        (
            "How would you frame a business question as a machine learning problem?",
            "Clarify the decision the model supports, define the target and "
            "success metric, choose offline vs online evaluation, and check that "
            "the data exists. Mention starting with a simple baseline.",
        ),
        (
            "How do you avoid overfitting?",
            "Use a proper train/validation/test split, cross-validation and "
            "regularisation, keep the model as simple as the problem allows, and "
            "monitor performance on new data after deployment.",
        ),
        (
            "Explain precision and recall with an example.",
            "Precision is how many predicted positives are correct; recall is how "
            "many actual positives were found. Use a concrete case such as fraud "
            "or spam, and explain which error is more costly for that business.",
        ),
        (
            "How do you know a model is useful in production?",
            "Track business metrics alongside model metrics, compare against the "
            "current process, monitor drift and retrain triggers, and run an A/B "
            "test where possible.",
        ),
        (
            "How do you handle missing data?",
            "First understand why it is missing. Choose deletion, mean/median "
            "imputation, model-based imputation or a missing indicator depending "
            "on the mechanism, and validate the impact on evaluation.",
        ),
    ],
    "Frontend Developer": [
        (
            "Explain how state and props work together in React.",
            "Props flow down from parent to child and are read-only; state is "
            "owned by a component and changes trigger re-renders. Explain lifting "
            "state up and keeping state close to where it is used.",
        ),
        (
            "How do you make a page accessible and responsive?",
            "Use semantic HTML, labels and focus styles, keyboard-test every "
            "interaction, keep contrast high, and use fluid layouts with "
            "min-width media queries. Mention testing with a screen reader.",
        ),
        (
            "What causes layout shift and how do you prevent it?",
            "Images without dimensions, late-loading fonts and injected content "
            "push elements around. Reserve space with width/height or aspect "
            "ratio, preload key assets, and avoid inserting banners above content.",
        ),
        (
            "When do you extract a component?",
            "When it has a clear responsibility, is reused, or the parent becomes "
            "hard to read. Avoid premature abstraction: extract when duplication "
            "and complexity justify it.",
        ),
        (
            "How would you optimise a slow React page?",
            "Measure first with the Profiler and network panel, then fix the "
            "actual bottleneck: unnecessary re-renders, large bundles, slow API "
            "calls or unoptimised images. Mention memoisation only after measuring.",
        ),
    ],
    "Backend Developer": [
        (
            "How do you design a REST API for a new resource?",
            "Start from the use cases, use clear resource URLs and HTTP verbs, "
            "define request/response shapes, status codes and validation. "
            "Mention pagination, versioning and consistent error formats.",
        ),
        (
            "Explain database indexes and when to add one.",
            "An index speeds up reads on filtered or sorted columns at the cost "
            "of write speed and storage. Add indexes for frequent queries and "
            "check the query plan rather than guessing.",
        ),
        (
            "How do you keep an API secure?",
            "Hash passwords, use short-lived tokens, validate and authorise every "
            "request, rate-limit, avoid leaking internal errors, and keep "
            "dependencies patched. Mention least privilege for database users.",
        ),
        (
            "How would you handle a request that takes too long?",
            "Measure where time goes, optimise queries and remove N+1 calls, add "
            "caching, and move genuinely long work to a background job with a "
            "status endpoint.",
        ),
        (
            "How do you debug a 500 error in production?",
            "Check structured logs and the stack trace, reproduce with the same "
            "input, inspect recent deploys and dependencies, then add a regression "
            "test before fixing.",
        ),
    ],
    "Full Stack Developer": [
        (
            "Walk me through a feature from database to UI.",
            "Describe the data model, API contract, validation on both sides, UI "
            "state and the error paths. Finish with how you tested each layer.",
        ),
        (
            "How do you keep frontend and backend validation in sync?",
            "Treat the server as the source of truth, share the rules where "
            "possible, and mirror them on the client only for fast feedback. "
            "Mention handling server errors gracefully.",
        ),
        (
            "How do you handle authentication across the stack?",
            "Explain login, password hashing, token or session storage, attaching "
            "the token to requests, protecting routes on the server, and logout "
            "invalidation.",
        ),
        (
            "How do you test a full-stack feature?",
            "Unit-test the logic, integration-test the API, and add one or two "
            "end-to-end tests for the critical user journey. Mention test data "
            "isolation.",
        ),
        (
            "How would you improve performance across the app?",
            "Measure frontend and backend separately: bundle size, rendering, "
            "query count, indexes and caching. Fix the largest measured cost "
            "first and re-measure.",
        ),
    ],
    "DevOps Engineer": [
        (
            "Explain the difference between a container and a virtual machine.",
            "A VM virtualises hardware with its own OS; a container shares the "
            "host kernel and packages the app with its dependencies, so it starts "
            "faster and is lighter. Mention isolation trade-offs.",
        ),
        (
            "How would you design a CI/CD pipeline for a web app?",
            "On every push: install, lint, test, build an artifact, scan, deploy "
            "to staging, run smoke tests, then promote to production with a "
            "manual or automated gate and a rollback plan.",
        ),
        (
            "What does a Kubernetes deployment do?",
            "It declares the desired state for pods, manages rolling updates and "
            "rollbacks, and works with services and probes to keep the app "
            "healthy. Mention replica counts and resource limits.",
        ),
        (
            "How do you roll back a bad deployment?",
            "Keep previous artifacts, use versioned releases, watch health checks "
            "and error rates, and roll back quickly with a documented command. "
            "Then run a post-mortem.",
        ),
        (
            "How do you monitor a production service?",
            "Combine metrics, logs and traces, define SLOs and alerts on user "
            "impact rather than every error, and keep dashboards and runbooks "
            "current.",
        ),
    ],
    "QA Engineer": [
        (
            "How do you decide what to automate and what to test manually?",
            "Automate stable, repetitive, high-value flows; keep exploratory and "
            "usability testing manual. Prioritise by risk and run automated tests "
            "in CI.",
        ),
        (
            "Write test cases for a login form. What do you cover?",
            "Valid login, wrong password, unknown email, empty fields, invalid "
            "email format, password rules, rate limiting, session persistence and "
            "logout. Include accessibility and security cases.",
        ),
        (
            "What is the difference between smoke, regression and acceptance testing?",
            "Smoke checks the build is usable, regression checks existing features "
            "still work, and acceptance confirms the feature meets requirements. "
            "Explain when each runs.",
        ),
        (
            "How do you report a bug so a developer can fix it quickly?",
            "Give a clear title, environment, exact steps, expected vs actual "
            "result, evidence and severity. Reproduce it reliably and note any "
            "workaround.",
        ),
        (
            "How do you test an API?",
            "Cover status codes, response shape, validation errors, auth and "
            "authorisation, edge cases, idempotency and performance. Automate the "
            "suite and run it in CI.",
        ),
    ],
    "Product Manager": [
        (
            "How do you decide what goes on the roadmap?",
            "Tie items to goals, estimate impact and effort, weigh evidence from "
            "users and data, and make trade-offs explicit. Explain how you "
            "communicate what you are not doing.",
        ),
        (
            "How do you write a good user story?",
            "Describe the user, the need and the value, with clear acceptance "
            "criteria and no implementation detail. Keep it small enough to ship "
            "and test.",
        ),
        (
            "How do you measure the success of a feature?",
            "Define the behaviour change and a metric before launch, set a "
            "baseline and target, and track adoption, retention and guardrail "
            "metrics after release.",
        ),
        (
            "How do you handle conflicting stakeholder priorities?",
            "Surface the trade-offs, return to shared goals and data, document "
            "the decision and its rationale, and escalate only when the decision "
            "cannot be made at your level.",
        ),
        (
            "How do you say no to a request?",
            "Acknowledge the need, explain the current priorities and evidence, "
            "offer an alternative or a place in the backlog, and follow up so the "
            "person is not left guessing.",
        ),
    ],
    "UX Designer": [
        (
            "Walk me through your design process for a new feature.",
            "Discovery and research, problem framing, sketches and wireframes, "
            "prototyping, usability testing, iteration and handoff. Mention how "
            "you involve engineers early.",
        ),
        (
            "How do you run usability testing?",
            "Define tasks and success criteria, recruit representative users, "
            "moderate without leading, observe and record, then prioritise the "
            "findings by severity.",
        ),
        (
            "How do you balance user needs with business goals?",
            "Make both explicit, look for solutions that serve both, and use "
            "evidence to show trade-offs. Escalate with options rather than "
            "silently dropping one side.",
        ),
        (
            "How do you design accessible interfaces?",
            "Semantic structure, readable contrast, visible focus, keyboard "
            "paths, meaningful labels and alternatives for media. Test with real "
            "assistive technology.",
        ),
        (
            "What do you do with conflicting research findings?",
            "Check the method and sample, segment the findings, look for the "
            "underlying need, and run a focused follow-up test before deciding.",
        ),
    ],
    "Mobile Developer": [
        (
            "How do you handle offline support in a mobile app?",
            "Cache data locally, queue writes, show sync state, resolve conflicts "
            "with a clear rule, and retry with backoff when connectivity returns.",
        ),
        (
            "Explain the Android activity lifecycle.",
            "Cover onCreate, onStart, onResume, onPause, onStop, onDestroy, and "
            "how configuration changes recreate activities. Explain where to save "
            "and restore state.",
        ),
        (
            "How do you optimise app startup time?",
            "Measure cold start, defer non-critical work, lazy-load features, "
            "reduce dependency initialisation, and profile before and after each "
            "change.",
        ),
        (
            "How do you keep a mobile UI consistent across screen sizes?",
            "Use responsive layouts and constraints, scalable text, tested "
            "breakpoints and design tokens. Test on small phones and tablets.",
        ),
        (
            "How do you release and roll back an app update?",
            "Use staged rollouts, feature flags and crash monitoring; pause or "
            "halt the rollout if crash rates rise, then ship a fixed build.",
        ),
    ],
    "General": [
        (
            "Tell me about yourself and why you are a good fit for this role.",
            "Give a 60-90 second arc: current role and strengths, one or two "
            "relevant achievements with numbers, why this role and company, and "
            "what you want to do next. Keep it relevant to the job description.",
        ),
        (
            "What interests you about this company?",
            "Name something specific: a product, a recent launch, their approach "
            "or a value you share, and connect it to the work you want to do. "
            "Research the company site and recent news first.",
        ),
        (
            "Describe a project you are most proud of.",
            "Pick a relevant project, explain the problem, your specific role, "
            "the constraints and the measurable result. Be ready for follow-up "
            "questions about trade-offs.",
        ),
        (
            "How do you prioritise when everything is urgent?",
            "Explain how you weigh impact and deadline, communicate trade-offs, "
            "protect focused time, and check priorities with the people affected.",
        ),
        (
            "Tell me about a time you received difficult feedback.",
            "Choose a real example, show that you listened without defensiveness, "
            "describe the concrete change you made, and the improvement that "
            "followed.",
        ),
    ],
}

BEHAVIOURAL_QUESTIONS = [
    (
        "Tell me about a time you disagreed with a teammate. How did you handle it?",
        "Focus on the issue, not the person: how you listened, shared evidence, "
        "found a compromise and preserved the relationship. " + STAR_HINT,
    ),
    (
        "Describe a deadline you nearly missed. What did you change?",
        "Be honest about the warning signs, how you raised them early, what you "
        "cut or renegotiated, and the process change you kept afterwards.",
    ),
    (
        "Tell me about a mistake you made and what you learned.",
        "Pick a real, low-drama example. Take ownership, explain the impact, the "
        "fix, and the specific habit or check you added to prevent a repeat.",
    ),
    (
        "Give an example of learning a new skill quickly.",
        "Explain why you needed it, how you learned (docs, practice, mentor), "
        "how you verified progress, and where you applied it to deliver a result.",
    ),
]


def _skill_questions(description: str, role_skills) -> list:
    """Build up to three questions from skills named in the job description."""
    if not description:
        return []

    mentioned = detect_skills(description)
    if not mentioned:
        return []

    # Prefer skills that are also expected for the role.
    prioritised = [skill for skill in mentioned if skill in role_skills]
    prioritised += [skill for skill in mentioned if skill not in role_skills]
    chosen = prioritised[:3]

    questions = []
    for skill in chosen:
        questions.append(
            {
                "category": "Technical",
                "question": (
                    f"The job description mentions {skill}. Tell me about a "
                    f"project where you used it."
                ),
                "answer": (
                    "Choose a real example. Explain the goal, what you personally "
                    f"did with {skill}, the trade-offs you considered and the "
                    "measurable outcome. If your experience is limited, say so "
                    "honestly and describe how you would get up to speed."
                ),
            }
        )
    return questions


def _normalise_questions(items, limit=14):
    questions = []
    seen = set()
    for item in items or []:
        if not isinstance(item, dict):
            continue
        question = str(item.get("question") or "").strip()[:400]
        answer = str(item.get("answer") or "").strip()[:1200]
        if not question or not answer or question.lower() in seen:
            continue
        seen.add(question.lower())

        category = str(item.get("category") or "Technical").strip()[:40]
        if category not in CATEGORIES:
            category = "Technical"

        questions.append(
            {"category": category, "question": question, "answer": answer}
        )
        if len(questions) >= limit:
            break
    return questions


def generate_questions(company: str, job_title: str, description: str, ai_config=None):
    """Return (result, provider, notice).

    result = {"questions": [...], "focus_areas": [...], "role": "..."}
    """
    ai_config = ai_config or {}
    api_key = (ai_config.get("api_key") or "").strip()

    if api_key:
        try:
            result = _generate_with_ai(company, job_title, description, ai_config)
            if result and result["questions"]:
                return result, "ai", None
            raise ValueError("AI response contained no usable questions")
        except Exception:
            return (
                _generate_locally(company, job_title, description),
                "local-fallback",
                "The AI service was unavailable, so a local question set was "
                "generated instead.",
            )

    return _generate_locally(company, job_title, description), "local", None


def _generate_locally(company: str, job_title: str, description: str) -> dict:
    role = match_role(job_title)
    role_skills = set(ROLE_SKILLS[role])

    questions = [
        {"category": "Technical", "question": question, "answer": answer}
        for question, answer in ROLE_QUESTIONS[role]
    ]

    questions.extend(_skill_questions(description, role_skills))

    questions.extend(
        {"category": "Behavioural", "question": question, "answer": answer}
        for question, answer in BEHAVIOURAL_QUESTIONS
    )

    company_name = company.strip() or "this company"
    title = job_title.strip() or "this role"
    questions.append(
        {
            "category": "Role fit",
            "question": f"Why do you want to work at {company_name} as a {title}?",
            "answer": (
                "Connect three things: something specific about the company, why "
                "this role fits your skills, and what you want to contribute in "
                "the first year. Avoid generic praise; use details from the job "
                "description and the company website."
            ),
        }
    )
    questions.append(
        {
            "category": "Role fit",
            "question": "What would you aim to achieve in your first 30 days?",
            "answer": (
                "Talk about listening and learning first: understanding the team, "
                "product and users, then delivering one small, visible result. "
                "Show that you plan to ask for feedback and adjust."
            ),
        }
    )

    focus_areas = detect_skills(description)[:8]

    return {
        "questions": _normalise_questions(questions),
        "focus_areas": focus_areas,
        "role": role,
    }


def _generate_with_ai(company: str, job_title: str, description: str, ai_config: dict):
    prompt = f"""Create interview preparation questions for this job.

Company: {company or "Unknown"}
Role: {job_title or "Unknown"}
Job description:
\"\"\"
{description[:6000] or "No description was provided. Use the role title."}
\"\"\"

Return ONLY a valid JSON object with this exact shape:
{{
  "questions": [
    {{
      "category": "Technical",
      "question": "<interview question>",
      "answer": "<2-4 sentence guidance on how to answer well>"
    }}
  ],
  "focus_areas": ["skill or topic", ...]
}}

Rules:
- Produce 10 to 14 questions.
- Use only these categories: Technical, Behavioural, Role fit, Problem solving.
- Mix 5-7 technical questions specific to the job description, 3-4
  behavioural questions, and 1-2 role-fit questions.
- Answer guidance must be interview advice, never invented personal
  experience or facts about the candidate.
- Do not wrap the JSON in markdown."""

    data = call_ai_json(
        ai_config,
        "You are an experienced technical interviewer. Be specific, practical "
        "and concise. Return only valid JSON.",
        prompt,
    )

    questions = _normalise_questions(data.get("questions") if isinstance(data, dict) else None)
    focus_areas = []
    if isinstance(data, dict) and isinstance(data.get("focus_areas"), list):
        for item in data["focus_areas"]:
            text = str(item).strip()[:60]
            if text and text not in focus_areas:
                focus_areas.append(text)
        focus_areas = focus_areas[:8]

    return {
        "questions": questions,
        "focus_areas": focus_areas,
        "role": match_role(job_title),
    }
