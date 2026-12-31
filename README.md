# Resume Builder with NLP Feedback

A full-stack resume builder with live preview, ATS-friendly templates, PDF export, and **two kinds of feedback**:

- **Rule-based feedback** from a separate Python NLP service (weak verbs, passive voice, missing measurable results, bullet length and clarity, job-description keyword matching). It needs no LLM, and every finding explains itself.
- **Optional AI suggestions** for the summary and experience text, through any OpenAI-compatible API (hosted open-weights models included).

If the AI provider is switched off, rate limited or down, the app keeps working and the rule-based feedback still runs. See [How it behaves without the LLM](#how-it-behaves-without-the-llm).

| | |
|---|---|
| Frontend | React 19, Vite 7, Tailwind 4, Redux Toolkit (Vercel) |
| API | Node, Express 5, MongoDB/Mongoose 9, Zod, JWT (Render) |
| Analyzer | Python, FastAPI, spaCy `en_core_web_sm` (Render) |
| Database | MongoDB Atlas |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    SPA["React SPA"]
  end
  subgraph API["Node API (Express 5)"]
    MW["CORS allow-list, helmet, rate limits,<br/>Zod validation, error handler"]
    CTRL["users / resumes / ai / analysis"]
    PROV["services/aiProvider<br/>(OpenAI-compatible, env-configured)"]
    ANC["services/analyzerClient<br/>(timeout, shared secret)"]
  end
  subgraph Py["Python analyzer (FastAPI)"]
    RULES["rules: weak verbs, metrics,<br/>quality, keywords"]
    NLP["spaCy tagger+lemmatizer<br/>or lite mode"]
  end
  DB[("MongoDB Atlas")]
  IK["ImageKit (profile photos)"]
  LLM["LLM API (optional)"]

  SPA -->|"JWT, JSON"| MW --> CTRL
  CTRL --> DB
  CTRL --> IK
  CTRL --> PROV -.->|"may be off / limited / down"| LLM
  CTRL --> ANC -->|"HTTPS + X-API-Key"| RULES --> NLP
```

The browser only ever talks to the Node API. The LLM key, analyzer URL and analyzer key stay on the server.

## How it behaves without the LLM

| Situation | What the user sees | What keeps working |
|---|---|---|
| `AI_ENABLED=false`, or no AI key/model configured | AI buttons are disabled with a notice; PDF import shows that it needs AI | Editing, saving, templates, PDF export, **Feedback tab** |
| Provider rate limits (429) or is slow/down | A notice under the button with the reason (`AI_RATE_LIMITED`, `AI_TIMEOUT`, `AI_UNAVAILABLE`) | Everything above |
| Analyzer unavailable | The Feedback tab shows a message and "your resume is unaffected" | Editing, saving, AI suggestions |
| Analyzer asleep (free tier) | "The feedback service may be waking up" after 5 s; the request waits up to `ANALYZER_TIMEOUT_MS` | Everything else |

The frontend learns what is switched on from `GET /api/features`. This is covered by automated tests (`backend/tests/analysis.test.js`, "LLM-independent fallback").

## Run it locally

Requirements: Node >= 20.19, Python 3.11+, a MongoDB URI (Atlas free tier works).

```bash
# 1. Settings (once)
cd backend && cp .env.sample .env      # fill in MONGODB_URI and a JWT_SECRET of 32+ random characters
cd ../frontend && cp .env.sample .env  # VITE_BASE_URL=http://localhost:3000 (the API's address)
cd ..

# 2. Install and start the frontend and the backend together
npm install                            # installs the helper that runs both
npm run install:all                    # installs backend/ and frontend/ packages
npm run dev                            # backend on :3000, frontend on http://localhost:5173
#   or one at a time:  (cd backend && npm run dev)   (cd frontend && npm run dev)

# 3. Analyzer (optional but recommended)
cd analyzer && python -m venv .venv && source .venv/bin/activate   # Windows Git Bash: source .venv/Scripts/activate
pip install -r requirements.txt       # includes the pinned en_core_web_sm model
ANALYZER_API_KEY=choose-a-long-random-value uvicorn app.main:app --port 8000
# then in backend/.env:  ANALYZER_URL=http://localhost:8000  and the same ANALYZER_API_KEY
#
# If spaCy will not install (for example on a very new Python version), the analyzer still works in
# lite mode: pip install fastapi uvicorn   (GET /health then reports "mode": "lite")
```

Without an AI key the app still runs; without the analyzer the Feedback tab shows that it isn't available. Both are optional.

## Environment variables

**API (`backend/.env`, documented in `backend/.env.sample`)**

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string (database name `resume-builder` is appended) |
| `JWT_SECRET` | yes | At least 32 characters; the server refuses to start otherwise |
| `CORS_ORIGINS` | in production | Comma-separated exact origins, e.g. `https://your-app.vercel.app`. Unset: localhost dev origin outside production, none in production |
| `TRUST_PROXY` | behind a proxy | Number of proxy hops (Render: start with `1` and verify, see [deployment](docs/DEPLOYMENT.md)) |
| `IMAGEKIT_PRIVATE_KEY` | for photo upload | Without it only photo upload is unavailable |
| `MAX_UPLOAD_MB` | no | Photo size limit, default 5 |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | for AI | Any OpenAI-compatible provider. `OPENAI_*` names still work |
| `AI_ENABLED` | no | `false` switches AI off |
| `AI_TIMEOUT_MS`, `AI_MAX_RETRIES`, `AI_JSON_MODE` | no | Defaults 20000, 0, true (`false` for providers without `response_format`) |
| `ANALYZER_URL`, `ANALYZER_API_KEY` | for feedback | Both needed to enable the analyzer |
| `ANALYZER_ENABLED`, `ANALYZER_TIMEOUT_MS` | no | `false` switches it off; timeout default 60000 |
| `RATE_LIMIT_<LOGIN\|REGISTER\|AI\|ANALYSIS\|PUBLIC>_MAX` / `_WINDOW_MIN` | no | Overrides; `RATE_LIMIT_ENABLED=false` disables limiting |
| `PORT`, `NODE_ENV` | no | Standard |

**Analyzer (set in the shell or the host; it does not read a `.env` file)**

| Variable | Purpose |
|---|---|
| `ANALYZER_API_KEY` | Required. Shared secret checked on `/v1/analyze`; without it the service answers 503 |
| `ANALYZER_USE_SPACY` | `false` runs lexicon-only "lite" mode (less memory) |
| `ANALYZER_MIN_WORDS`, `ANALYZER_MAX_WORDS`, `ANALYZER_MAX_COMMAS`, `ANALYZER_MAX_BULLETS`, `ANALYZER_MAX_KEYWORDS` | Rule thresholds and caps (defaults 6, 30, 3, 300, 25) |

**Frontend (`frontend/.env`)**: `VITE_BASE_URL`, the API's public URL.

## API at a glance

All errors share one shape: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "path": "body.email", "message": "..." }] } }`. Codes in use: `VALIDATION_ERROR`, `INVALID_JSON`, `UNAUTHORIZED`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `PAYLOAD_TOO_LARGE`, `FILE_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE`, `AI_DISABLED`, `AI_RATE_LIMITED`, `AI_TIMEOUT`, `AI_UNAVAILABLE`, `AI_BAD_RESPONSE`, `ANALYZER_DISABLED`, `ANALYZER_TIMEOUT`, `ANALYZER_UNAVAILABLE`, `IMAGE_UPLOAD_FAILED`, `IMAGE_UPLOAD_UNAVAILABLE`, `DB_UNAVAILABLE`, `INTERNAL_ERROR`.

| Route | Notes |
|---|---|
| `POST /api/users/register`, `/login` | Rate limited; login counts only failed attempts |
| `GET`, `PUT /api/users/security-questions` | List the questions; set yours (needs your password) |
| `POST /api/users/forgot-password/questions`, `/verify`, `/reset` | Password reset by security questions; rate limited, locks after 5 wrong tries |
| `PUT /api/users/password` | Change your password; signs out other devices |
| `POST /api/users/refresh`, `/logout` | Renew a 15-minute access token; end the session |
| `GET /api/users/export`, `DELETE /api/users/account` | Download your data; delete your account |
| `GET /api/users/resumes?page=1&limit=12` | Paginated (max 50), newest first, summaries only. Returns `{ resumes, pagination: { page, limit, total, totalPages, hasMore } }` |
| `POST /api/resumes/create`, `PUT /update`, `GET /get/:id`, `DELETE /delete/:id` | Owner-scoped; unknown or foreign ids give 404 |
| `GET /api/resumes/public/:id` | Public, rate limited, omits `userId` |
| `POST /api/ai/enhance-pro-sum`, `/enhance-job-desc`, `/upload-resume` | Per-user rate limit; prompts are built server-side |
| `POST /api/analysis` | Sends the current draft to the analyzer; per-user rate limit |
| `GET /api/features` | Which optional features are on (no secrets) |
| `GET /health` | 200 only when the database is connected |

## The analyzer

Rules, response format and limitations: [docs/ANALYZER.md](docs/ANALYZER.md). Real before/after output: [docs/BEFORE_AFTER.md](docs/BEFORE_AFTER.md). Measured memory, latency and test results: [docs/MEASUREMENTS.md](docs/MEASUREMENTS.md).

## Tests

```bash
cd backend  && npm test                       # Jest + Supertest (no database needed; models are stubbed)
cd analyzer && pip install -r requirements-dev.txt && python -m pytest -q
# end-to-end against a running analyzer:
ANALYZER_E2E_URL=http://localhost:8000 ANALYZER_E2E_KEY=<its key> npm test     # in backend/
```

GitHub Actions (`.github/workflows/ci.yml`) runs the Jest suite, frontend lint and build, the pytest suite, and the Node-to-analyzer end-to-end tests. The database layer is stubbed in tests, so MongoDB behavior (indexes, real queries) is not covered by automated tests.

## Deployment

Vercel (frontend) + Render (API and analyzer) + MongoDB Atlas. Step-by-step settings, service-to-service security, free-tier behavior and a pre-flight checklist: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Accounts

Sign-up asks two security questions, used by **Forgot password**. Change your password or questions on the **Account** page (click your name).

## More

- [Security policy](SECURITY.md) and [threat model](docs/THREAT_MODEL.md)
- [Security report](docs/SECURITY_REPORT.md): what was fixed and what risks remain
[DEVELOPER.md](DEVELOPER.md) is the developer handbook: architecture, API, configuration and troubleshooting.
