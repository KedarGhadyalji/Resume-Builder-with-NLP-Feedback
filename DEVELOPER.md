# Developer handbook: Resume Builder with NLP Feedback

Written 30 December 2026 from the source code. Evidence labels: **Verified** means read in the code or run; **Inferred** is a reasoned reading; **Unverified** could not be checked. Nothing had been deployed when this was written. Where this file and the code disagree, the code wins.

## Contents

1. [Project overview](#1-project-overview) · 2. [Repository structure](#2-repository-structure) · 3. [Architecture](#3-architecture-overview) · 4. [Execution flow](#4-execution-flow) · 5. [Request lifecycle](#5-request-lifecycle) · 6. [Frontend](#6-frontend-architecture-and-flow) · 7. [Authentication](#7-authentication-and-authorization) · 8. [Database](#8-database-architecture) · 9. [Data lifecycle](#9-data-lifecycle) · 10. [API](#10-api-documentation) · 11. [Business logic](#11-business-logic) · 12. [State](#12-state-management) · 13. [Integrations](#13-external-services-and-integrations) · 14. [Configuration](#14-environment-variables-and-configuration) · 15. [Errors](#15-error-handling-and-failure-management) · 16. [Security](#16-security-architecture) · 17. [Performance](#17-performance-and-scalability) · 18. [Dependencies](#18-dependency-graph) · 19. [Design decisions](#19-important-design-decisions) · 20. [Patterns](#20-coding-patterns-and-conventions) · 21. [Extending](#21-conventions-for-future-development) · 22. [Key files](#22-files-worth-knowing) · 23. [Gotchas](#23-common-pitfalls-and-gotchas) · 24. [Technical debt](#24-technical-debt-and-known-limitations) · 25. [Glossary](#25-glossary) · 26. [Local setup](#26-local-development-setup) · 27. [Build and deploy](#27-build-and-deployment-architecture) · 28. [Infrastructure](#28-infrastructure-and-production-environment) · 29. [Testing](#29-testing-and-quality-assurance) · 30. [Commands](#30-development-commands) · 31. [Background work](#31-background-processing-and-events) · 32. [Observability](#32-observability-and-monitoring) · 33. [Troubleshooting](#33-debugging-and-troubleshooting) · 34. [Open questions](#34-known-limitations-and-unresolved-questions) · 35. [Extension points](#35-future-architecture-and-extension-points) · 36. [Maintenance](#36-documentation-maintenance)

## 1. Project overview

A web app for writing resumes, previewing them in six templates, printing them to PDF and getting feedback on the wording. Its distinguishing part is a **rule-based analyzer** that explains what is weak in each bullet and works without any AI. AI rewriting and PDF import are optional extras.

Actors: a signed-in **owner** who edits their own resumes, and an anonymous **visitor** who opens a public resume link. There is no administrator role.

| Part | Folder | Technology (locked versions) |
|---|---|---|
| Single-page app | `frontend/` | React 19.2, Vite 7.3, Tailwind 4.1, Redux Toolkit 2.11, React Router 7.18, Axios |
| API | `backend/` | Node >= 20.19 (ES modules), Express 5.2, Mongoose 9.13, Zod 4.6 |
| Feedback service | `analyzer/` | Python 3.11 in CI, FastAPI, spaCy 3.8 with `en_core_web_sm` |
| Data | MongoDB | database `resume-builder` (name fixed in `configs/db.js`) |

Guiding idea (**Inferred** from the structure): every optional dependency (AI, analyzer, image host) can be missing and the rest still works.

## 2. Repository structure

| Path | Holds | Should not hold |
|---|---|---|
| `backend/routes` | Path, middleware order | Logic |
| `backend/controllers` | One function per endpoint; database calls live here | Input parsing |
| `backend/schemas` | Zod rules for every input | Database access |
| `backend/middlewares` | Auth, validation, rate limits, errors | Feature logic |
| `backend/services` | Clients for the AI provider and analyzer | Express objects |
| `backend/utils` | Small shared helpers (sessions, photos, passwords, limits, logging) | Route handling |
| `backend/models` | Mongoose schemas | |
| `frontend/src/pages` | One component per route | Shared widgets |
| `frontend/src/components` | Widgets; `templates/` renders resumes | |
| `frontend/src/{configs,utils,hooks}` | API client, tokens, feature flags | UI |
| `analyzer/app` | `main.py` (HTTP), `nlp.py` (tokens), `rules/` (findings), `lexicon.py` (word lists) | Storage |
| `docs/` | Deployment, analyzer, measurements, security | |
| `.github/workflows` | CI, audit, CodeQL, secret scan | |

`backend/scripts/check-reset.js` checks a running API. `analyzer/scripts` measures the service and regenerates the before/after examples. The root `package.json` runs the three processes together, using `scripts/dev-analyzer.mjs` for the analyzer.

## 3. Architecture overview

```mermaid
flowchart LR
  B["Browser: React app"] -->|"JSON or multipart, bearer token"| A["Express API"]
  A --> M[("MongoDB")]
  A -->|"X-API-Key"| N["FastAPI analyzer"]
  A -.->|"optional"| L["OpenAI-compatible AI"]
  A -.->|"optional"| I["ImageKit"]
  B -->|"loads photos"| I
  V["Visitor"] -->|"/view/:id"| B
```

The API is a layered monolith: route, middleware, controller, model or service. There is **no repository layer and no dependency injection**; controllers import models directly. The analyzer is a separate, stateless process. The browser never talks to it, so its key stays on the server.

## 4. Execution flow

**API** (`server.js` then `app.js`). `server.js` validates `MONGODB_URI` and `JWT_SECRET` (32+ characters), connects to MongoDB with a 10 s server-selection timeout, then listens on `PORT` (3000). A failure prints a hint and exits with code 1. `app.js` builds the app without connecting or listening, which lets tests import it. `dotenv` reads `.env` from the **working directory**.

`app.js` order: trust proxy, helmet, CORS, JSON parser (512 KB), `/`, `/health`, routers, `/api/features`, 404 handler, error handler.

**Analyzer.** The FastAPI lifespan hook loads spaCy once (`nlp.load`); any failure switches to lite mode. The API key is checked per request.

**Frontend.** `main.jsx` mounts Redux and the router. `App.jsx` asks `GET /api/users/data` if a token is stored, then renders. Pages are loaded lazily; `Home` is in the first download.

**Shutdown:** neither service has its own signal handling or connection cleanup. No workers or CLI processes run alongside them.

## 5. Request lifecycle

```mermaid
sequenceDiagram
  participant C as Browser
  participant E as Express
  participant L as Limiter
  participant P as protect
  participant V as validate
  participant H as Controller
  participant D as MongoDB
  C->>E: request
  E->>L: per route
  L->>P: within limit
  P->>D: does the session exist
  P->>V: req.userId, req.sessionId
  V->>H: parsed input replaces req.body / params
  H->>D: queries filtered by userId
  H-->>C: JSON
  Note over E,H: any throw or rejected promise reaches errorHandler
```

Deviations to know:
- Order differs by route. AI and analysis routes run `protect` **before** the limiter so it can count per user. Login runs `loginLimiter`, `validate`, then `accountLimiter`, because the latter needs a parsed email.
- Query results go to `req.validatedQuery`, because Express 5 makes `req.query` read-only.
- `PUT /api/resumes/update` runs multer before validation; `resumeData` may be a JSON string (multipart) or an object.
- Express 5 forwards async errors, so controllers have no `try/catch` for them.

## 6. Frontend architecture and flow

| URL | Page | Access |
|---|---|---|
| `/` | `Home` | public |
| `/privacy`, `/terms`, `/contact` | text pages | public |
| `/forgot-password` | `ForgotPassword` | public |
| `/view/:resumeId` | `Preview` | public |
| `/app` | `Layout` then `Dashboard` | signed in |
| `/app/account` | `Account` | signed in |
| `/app/builder/:resumeId` | `ResumeBuilder` | signed in |

`Layout` shows `Login` in place of the page when there is no user (`?state=register` picks the form). This is only a convenience; the API enforces access.

`ResumeBuilder` owns the whole draft in local state. Seven steps (`personal`, `summary`, `experience`, `education`, `projects`, `skills`, `feedback`) edit parts of it, and `ResumePreview` renders it with one of six templates (`classic`, `minimal-image`, `executive`, `right-sidebar`, `cascade`, `halley`). Nothing is saved until **Save Progress**; template and colour changes are also unsaved until then. Visibility and "hide contact" save immediately.

- **PDF export** is `window.print()` with print CSS in `ResumePreview.jsx`. **Verified:** a three-page sample printed unclipped in Chromium with the default template.
- **PDF import** happens in the browser: `react-pdftotext` extracts text, and only the text goes to the API. The worker is bundled locally (`utils/pdfWorker.js`).
- **Photos** are cropped in the browser (`react-easy-crop`, `utils/cropImage.js`) into a PNG `File` that is sent on save.
- **Styling:** `index.css` (tokens, fonts) and `styles/app.css` (accent remap, focus ring, reduced motion, greys). Templates keep the Outfit font and Tailwind's normal greys and corners through `#resume-preview` overrides.
- **Feedback states:** `ResumeFeedback` handles loading, a "waking up" hint after 5 s, errors and results. AI buttons are disabled with `AiNotice` when `/api/features` says AI is off.
- There is no server rendering, hydration or client data cache.

## 7. Authentication and authorization

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant S as sessions
  B->>A: login (email, password)
  A->>S: create session (hash of refresh token, 7 days)
  A-->>B: access token (15 min) + refresh token
  B->>A: request with access token
  A->>S: session still exists?
  A-->>B: 401 "Unauthorized: ..." when expired
  B->>A: POST /refresh
  A->>S: swap hash atomically
  A-->>B: new pair
  B->>A: repeat original request
```

- Access token: HS256 JWT `{ userId, sid }`. `protect` also requires the session document, so logout, password change and reset take effect **immediately**.
- Refresh token: `<sessionId>.<64 hex>`, stored only as SHA-256. It works once. Presenting a used one deletes the session (`utils/sessions.js`); up to 100 used hashes are kept.
- The 7-day lifetime is fixed at sign-in; refreshing does not extend it.
- Tokens live in `localStorage`. `utils/session.js` uses the Web Locks API so tabs refresh one at a time. **If a refresh reply is lost, the next attempt looks like reuse and signs the user out.**
- The client only refreshes on 401 messages starting `Unauthorized:`. "Password is incorrect" deliberately does not.
- **Authorization** is ownership only: every private resume query includes `userId: req.userId`.

**Password recovery** (no email is sent): `questions` returns the account's two questions, or two stable decoys for unknown emails (HMAC of the email with `JWT_SECRET`). `verify` counts the attempt before checking; 5 failures lock recovery for 15 minutes. Success gives a single-use token (10 minutes, stored hashed). `reset` changes the password and deletes all sessions. Answers are normalised (NFKC, lower case, single spaces) and bcrypt-hashed.

## 8. Database architecture

```mermaid
erDiagram
  USER ||--o{ RESUME : owns
  USER ||--o{ SESSION : has
  USER {
    string name
    string email UK
    string password "bcrypt"
    array securityQuestions "hidden"
    string resetTokenHash "hidden"
    date recoveryLockedUntil "hidden"
  }
  RESUME {
    ObjectId userId
    string title
    boolean public
    boolean hideContact
    string template
    string accent_color
    object personal_info
    array experience
    array project
    array education
    array skills
    array imageFileIds "hidden"
  }
  SESSION {
    ObjectId userId
    string tokenHash
    array usedHashes
    date expiresAt "TTL"
  }
```

Relationships are enforced **by application code only** (MongoDB has no foreign keys). Embedded arrays keep a resume in one document, read and written whole.

Indexes: `User.email` unique; `Resume {userId, updatedAt}`; `Session.userId`; `Session.expiresAt` with expiry 0, so MongoDB removes old sessions. Mongoose builds them automatically (**Unverified** against a live cluster by this author).

No transactions, migrations, seed data, soft deletion or database cascade. "Hidden" fields use `select: false` and must be requested with `+name`. **`password` is not hidden**: controllers blank it before returning a user.

Dates such as `start_date` are strings. `Resume.userId` is not marked required.

## 9. Data lifecycle

| Entity | Created | Changed | Deleted |
|---|---|---|---|
| User | `register` | password change or reset; security questions | `DELETE /account` |
| Resume | create, or AI import | `update` with `$set` | per resume, or with the account |
| Session | register, login, password change | refresh | logout, password events, reuse, expiry |
| Photo | on save with a file | a new upload adds another | with its resume or account |

Account deletion order (`accountController.js`): photos, resumes, sessions, user. The user goes last so a failed run can be repeated. A photo that cannot be removed is logged and counted in `photosLeft`. Export returns name, email, question texts and resumes, without hashes.

**Replaced photos are not deleted when replaced**; their ids accumulate until the resume is deleted. Photos uploaded before ids were recorded must be removed by hand in ImageKit.

## 10. API documentation

JSON everywhere. Auth column: **T** = bearer token. Errors are `{ "error": { "code", "message", "details?" } }`. No versioning; only the resume list paginates.

### Users (`/api/users`)

| Method and path | Auth | Input | Success | Notable errors | Limit |
|---|---|---|---|---|---|
| POST `/register` | | name, email, password, securityQuestions[2] | 201 tokens, user | 409 `CONFLICT` | REGISTER |
| POST `/login` | | email, password | 200 tokens, user | 401 | LOGIN, ACCOUNT |
| POST `/refresh` | | refreshToken | 200 new tokens | 401 | REFRESH |
| POST `/logout` | T | | 204 | | |
| GET `/data` | T | | user | 404 | |
| GET `/resumes` | T | `page`>=1, `limit` 1-50 (12) | summaries, `pagination` | 400 | |
| PUT `/password` | T | currentPassword, newPassword | new tokens | 401 | RECOVERY |
| GET `/security-questions` | | | question list | | |
| PUT `/security-questions` | T | password, securityQuestions | message | 401 | RECOVERY |
| POST `/forgot-password/questions` | | email | two questions | | RECOVERY |
| POST `/forgot-password/verify` | | email, answers[2] | resetToken | 400 `RECOVERY_FAILED` | RECOVERY |
| POST `/forgot-password/reset` | | resetToken, password | message | 400 `RESET_TOKEN_INVALID` | RECOVERY |
| GET `/export` | T | | account and resumes | | |
| DELETE `/account` | T | password | message, `photosLeft` | 401 | RECOVERY |

### Resumes (`/api/resumes`)

| Method and path | Auth | Input and behaviour | Errors |
|---|---|---|---|
| POST `/create` | T | `title`; 201 | 409 `RESUME_LIMIT` |
| GET `/get/:resumeId` | T | own resume | 404 |
| PUT `/update` | T | `resumeId`, `resumeData`, optional file `image`; unknown keys are stripped | 404, 413 `FILE_TOO_LARGE`, 400 or 415 `UNSUPPORTED_FILE_TYPE`, 502 `IMAGE_UPLOAD_FAILED`, 503 |
| DELETE `/delete/:resumeId` | T | removes resume and photos | 404 |
| GET `/public/:resumeId` | | only if `public`; no `userId`; drops email, phone and location if `hideContact`; limit PUBLIC | 404 |

### AI, analysis and service

| Method and path | Auth | Input | Returns | Limit |
|---|---|---|---|---|
| POST `/api/ai/enhance-pro-sum` | T | content <= 4000 | `enhancedContent` | AI |
| POST `/api/ai/enhance-job-desc` | T | content, position?, company? | `enhancedContent` | AI |
| POST `/api/ai/upload-resume` | T | resumeText <= 60000, title? | 201 `resumeId` | AI |
| POST `/api/analysis` | T | `sections`, `job_description?` <= 20000 | `analysis` | ANALYSIS |
| GET `/api/features` | | | `ai.enabled`, `analyzer.enabled` | |
| GET `/health` | | | 200, or 503 when the database is down | |
| GET `/` | | | plain text | |

AI errors: 503 `AI_DISABLED`, 429 `AI_RATE_LIMITED`, 504 `AI_TIMEOUT`, 502 `AI_UNAVAILABLE` / `AI_BAD_RESPONSE`. Analyzer: 503 `ANALYZER_DISABLED`, 504 `ANALYZER_TIMEOUT`, 502 `ANALYZER_UNAVAILABLE`, 413.

**Analyzer:** `GET /health` (open) and `POST /v1/analyze` (`X-API-Key`; 401, 503 if unconfigured, 413 over 300 bullets). API docs pages are disabled.

### Rate limits (`middlewares/rateLimit.js`)

| Name | Default | Counted by |
|---|---|---|
| LOGIN | 10 failures / 15 min | IP |
| ACCOUNT | 10 failures / 15 min | email |
| REGISTER | 10 / 60 min | IP |
| REFRESH | 60 / 15 min | IP |
| RECOVERY | 15 / 15 min, **shared by every route that uses it** | IP |
| AI | 20 / 60 min | user |
| ANALYSIS | 60 / 15 min | user |
| PUBLIC | 120 / 1 min | IP |

## 11. Business logic

- **Passwords** (`passwordPolicy.js`): 10+ characters, at most 72 bytes, at least 4 different characters, not on a short common list, no name or email part of 4+ letters. Login does not re-apply this, so older passwords work.
- **Resume cap:** `MAX_RESUMES` (50), checked before create and before spending an AI call. It is check-then-insert, so parallel requests could overshoot.
- **AI import:** only six content fields are accepted; a model cannot set owner, title, visibility or photo address.
- **AI prompts** are built on the server and tell the model to treat input as data and invent nothing. This lowers, but cannot remove, prompt-injection risk.
- **Analyzer** (`rules/bullets.py`): each non-empty line of an experience or project description is a bullet (leading glyphs removed).

| Rule | Fires when |
|---|---|
| `weak_verb` | Opens with a listed weak phrase, allowing lead-in words |
| `passive_voice` | A form of "be" plus a participle; skipped if `weak_verb` fired |
| `missing_metric` | No quantity; years and version numbers do not count. `info` if an outcome verb is present, else `warn` |
| `too_short` / `too_long` | Under 6 or over 30 words |
| `multiple_sentences`, `dense_clauses`, `first_person` | More than one sentence; over 3 commas; I, my, we, our |
| `repeated_opener` | Same first lemma as an earlier bullet in the same item |

**Keywords** (`rules/keywords.py`): 1 to 3 word phrases from the job posting, scored by count, length and whether technical; top 25. Each is `matched` (core words found in order), `partial` (all found, apart) or `missing`. There are no synonyms beyond the normalisation map. The analyzer never writes a number or achievement for the user.

## 12. State management

| State | Lives in |
|---|---|
| Signed-in user, loading flag | Redux `authSlice` |
| Tokens, AI consent | `localStorage` (`token`, `refreshToken`, `aiConsent`) |
| Resume draft, forms, dashboard pages | Component state |
| Feature flags | Module variable in `useFeatures`, fetched once per page load |
| Sessions, lockouts | MongoDB |
| Rate-limit counters | API process memory |
| Keyword and tagging tables | Analyzer process memory; no user data kept |

An unsaved draft is lost on leaving the builder.

## 13. External services and integrations

| Service | Sent | Auth | Failure and retry |
|---|---|---|---|
| MongoDB | all stored data | URI | startup exits; later failures give 503 or 500 |
| Analyzer | summary, skills, descriptions, job posting | shared `X-API-Key`, constant-time check | 60 s timeout, no retry |
| AI provider (`services/aiProvider.js`) | resume text | `AI_API_KEY` | 20 s timeout, 0 retries by default; `<think>` blocks stripped; JSON mode can be turned off |
| ImageKit | photo; upload asks for a 300×300 face crop | private key, client created on first use | 502 on upload; deletion failures are logged only |

There is no Redis, queue, email, payment or analytics service.

## 14. Environment variables and configuration

Loaded from the process environment; the API also reads `backend/.env` through `dotenv` (existing variables win). Only the first two below are validated at startup. Never commit values.

| Variable | Purpose | Required | Default | Used by | Production impact |
|---|---|---|---|---|---|
| `MONGODB_URI` | Connection string without database name | yes | | API | startup |
| `JWT_SECRET` | Signs tokens, seeds decoy questions | yes, 32+ | | API | changing it signs everyone out |
| `PORT` | Listen port | no | 3000 | API | set by the host |
| `NODE_ENV` | `production` tightens CORS default | prod | | API | |
| `CORS_ORIGINS` | Exact allowed origins, comma separated | prod | localhost:5173 outside production, none inside | API | wrong value blocks the site |
| `TRUST_PROXY` | Proxy hops | prod | off | API | wrong value breaks or weakens IP limits |
| `MAX_UPLOAD_MB` | Photo size | no | 5 | API | |
| `MAX_RESUMES` | Per account | no | 50 | API | storage |
| `IMAGEKIT_PRIVATE_KEY` | Photo upload and delete | for photos | | API | 503 without it |
| `AI_API_KEY` or `OPENAI_API_KEY` | Provider key | for AI | | API | cost |
| `AI_MODEL` or `OPENAI_MODEL` | Model | for AI | | API | |
| `AI_BASE_URL` or `OPENAI_BASE_URL` | Provider URL | no | SDK default | API | |
| `AI_ENABLED` | `false` turns AI off | no | on | API | |
| `AI_TIMEOUT_MS`, `AI_MAX_RETRIES` | Provider limits | no | 20000, 0 | API | |
| `AI_JSON_MODE` | `false` omits `response_format` | no | on | API | |
| `ANALYZER_URL` | Analyzer address | for feedback | | API | |
| `ANALYZER_API_KEY` | Shared secret, same on both | for feedback | | API, analyzer | |
| `ANALYZER_ENABLED`, `ANALYZER_TIMEOUT_MS` | Switch, timeout | no | on, 60000 | API | |
| `RATE_LIMIT_ENABLED` | `false` disables all limits | no | on | API | never in production |
| `RATE_LIMIT_<NAME>_MAX`, `_WINDOW_MIN` | Per limiter (section 10) | no | table | API | |
| `ANALYZER_USE_SPACY` | `false` for lite mode | no | true | analyzer | about 130 MB less memory |
| `ANALYZER_MIN_WORDS`, `_MAX_WORDS`, `_MAX_COMMAS` | Rule thresholds | no | 6, 30, 3 | analyzer | |
| `ANALYZER_MAX_BULLETS`, `_MAX_KEYWORDS` | Size limits | no | 300, 25 | analyzer | |
| `VITE_BASE_URL` | API address, **fixed at build time** | yes | | frontend | rebuild after changing |
| `API_URL` | Target of `check:reset` | no | localhost:3000 | script | |
| `ANALYZER_E2E_URL`, `_KEY` | Enable end-to-end tests | no | | tests | |
| `NODE_VERSION`, `PYTHON_VERSION` | Render runtimes | on Render | 22, 3.11.9 | `render.yaml` | |

The analyzer URL is not in `frontend` configuration on purpose. `backend/.env.sample` still lists the `OPENAI_*` names; the `AI_*` names override them.

## 15. Error handling and failure management

Throw `AppError(status, code, message, details?)`. `errorHandler.js` also translates parser, multer, cast, validation, duplicate-key and connection errors; anything else becomes 500 "Something went wrong". Only real faults are logged. A temp upload is removed on any error.

The client reads messages with `getErrorMessage`. Degradation: AI off or failing leaves editing and feedback working; analyzer off shows its own message; no ImageKit key disables only photo upload.

## 16. Security architecture

| Status | Controls |
|---|---|
| **Implemented** | Zod on inputs; ownership filters; bcrypt (cost 10); short tokens with revocable sessions; rate limits and lockout; CORS allow-list; helmet; upload type and content check; image host allow-list; safe errors; frontend CSP, HSTS, framing and referrer headers (`vercel.json`); dependency audit, CodeQL, gitleaks |
| **Partial** | AI consent is a browser setting only; limits are per process; image rule allows any `ik.imagekit.io` account |
| **Missing** | Email verification and email recovery; multi-factor sign-in; audit log storage and alerting |
| **Not applicable** | CSRF tokens (bearer header, no cookies); SQL injection (MongoDB; Zod types block operator objects); payments; multi-tenancy beyond per-user ownership |
| **Unverified** | Anything on a live deployment; no penetration test |

Output encoding relies on React escaping; no `dangerouslySetInnerHTML` use was found (**Inferred** from the files reviewed). Residual risks are listed in `docs/SECURITY_REPORT.md`; the main ones are guessable security answers and theft of the refresh token by injected script. Privacy text is written with India's DPDP Act in mind; no compliance is claimed.

## 17. Performance and scalability

Present: lazy routes, PDF reader loaded on demand, paginated list with a projection and matching index, batched spaCy tagging, model loaded once, unused pipeline parts disabled.

Measured: analyzer about 182 MB peak in spaCy mode, about 49 MB lite (`docs/MEASUREMENTS.md`, a 1-CPU Linux container, not Render). Frontend main script 344 kB after the last split.

Theoretical limits: in-memory rate limits prevent running several API instances without a shared store; `protect` adds one query per request; export and account deletion load all of a user's resumes; bcrypt and analysis are CPU bound on small hosts.

## 18. Dependency graph

```mermaid
flowchart TD
  R[routes] --> MW[middlewares] --> U[utils]
  R --> S[schemas] --> U
  R --> C[controllers]
  C --> M[models]
  C --> SV[services]
  C --> U
  U --> M
```

Analyzer: `main` to `nlp` and `rules`, both to `lexicon` and `config`. No circular imports were noticed (**Inferred**; no tool was run). Tight couplings: the schema shape is repeated in `models/Resume.js`, `schemas/resume.js`, the AI import prompt and the frontend forms; the analyzer response is repeated in `analyzer/app/schemas.py` and `ResumeFeedback.jsx`. `pdfjs-dist` is pinned to 4.8.69 to match `react-pdf`.

## 19. Important design decisions

| Decision | Reason | Basis |
|---|---|---|
| Separate Python analyzer | spaCy, independent of any AI provider | Verified in project plan and code |
| Own keyword extraction, no YAKE or scikit-learn | Memory: +40 MB and +111 MB measured | Verified (`MEASUREMENTS.md`) |
| Lite mode | Still works if spaCy cannot load | Verified |
| Security questions, not email | Free hosting blocks SMTP; owner's choice to avoid email | Verified decision |
| Bearer tokens, no cookies | Default Vercel and Render domains are different sites | Verified decision |
| Session lookup on every request | Makes logout immediate | Verified |
| Uniform recovery answers and decoys | Hide which emails exist | Verified in code |
| OpenAI-compatible client | Swap providers by configuration | Verified |
| Server builds AI prompts | Stops the endpoint being a free general proxy | Inferred |

## 20. Coding patterns and conventions

- ES modules with explicit `.js` extensions; named error helpers in `utils/AppError.js`.
- Success responses are plain objects, often with `message`; there is no wrapper.
- Controllers trust `req.body` because `validate` replaced it with parsed data.
- Security events use `securityLog(event, userId, details)`: one JSON line, silent in tests, **never** passwords, emails, answers or tokens.
- Database fields mix `snake_case` (resume content) and `camelCase`; keep each as it is.
- Resume templates receive `data` and `accentColor` and must hide empty fields.
- Comments explain why, not what.

## 21. Conventions for future development

**New endpoint:** schema in `schemas/`; controller function; route with `protect`, a limiter and `validate`; filter by `req.userId`; blank `password` if returning a user; add tests, including 401 and another user's data.

**New resume field:** `models/Resume.js`, `schemas/resume.js` (otherwise it is silently stripped), the form, all six templates, then the import prompt if the model should fill it.

**New analyzer rule:** add words to `lexicon.py`, a function in `rules/bullets.py`, a `RULE_LABELS` entry in `ResumeFeedback.jsx`, tests (they run in both modes); raise `RULES_VERSION`.

**New template:** component in `components/templates`, a `case` in `ResumePreview.jsx`, an entry in `TemplateSelector.jsx`; test printing.

**New integration:** a module in `services/`, map failures to `AppError`, add a timeout, make it optional, report it in `/api/features`, update CSP if the browser calls it, and update the Privacy page if user data is sent.

**New setting:** read it where used, add to `.env.sample`, section 14 and `render.yaml`.

## 22. Files worth knowing

| Area | Files |
|---|---|
| Startup | `backend/server.js`, `app.js`, `utils/env.js`, `configs/db.js` |
| Auth | `utils/sessions.js`, `middlewares/authMiddleware.js`, `frontend/src/utils/session.js`, `configs/api.js` |
| Recovery | `controllers/recoveryController.js`, `utils/securityQuestions.js` |
| Contracts | `backend/schemas/`, `analyzer/app/schemas.py` |
| Errors and limits | `middlewares/errorHandler.js`, `rateLimit.js` |
| Editor | `pages/ResumeBuilder.jsx`, `components/ResumePreview.jsx` |
| Analyzer rules | `app/lexicon.py`, `app/rules/` |
| Delivery | `render.yaml`, `frontend/vercel.json`, `.github/workflows/` |
| Test wiring | `backend/tests/setupEnv.js`, `mockSession.js`, `helpers.js` |

## 23. Common pitfalls and gotchas

- Start the API from `backend/`, or `.env` is not found. A UTF-16 `.env` (PowerShell redirection) cannot be read.
- Zod strips unknown resume keys without an error.
- `update` uses `$set`, so sending `personal_info` or an array replaces it whole.
- A resume whose photo address is not on `ik.imagekit.io` fails to save until a new photo is uploaded.
- **The builder's save shows only "Failed"**, hiding the server's reason (`toast.promise` in `ResumeBuilder.jsx`); check the Network tab.
- The builder's initial accent colour (`#4F46E5`) differs from the model default (`#3B82F6`).
- Emails are trimmed but not lower-cased when stored; the per-account limiter does lower-case.
- A password reset does not clear the sign-in limiter; wait 15 minutes or restart locally.
- Someone who knows an email can pause its sign-in or recovery for 15 minutes.
- The CSP allows only `*.onrender.com` as an API; `npm run dev` does not apply it.
- Python virtual environments break when the folder is renamed; delete and recreate `.venv`.
- In Git Bash on Windows, piping into `node` can fail with "stdin is not a tty".

## 24. Technical debt and known limitations

| Issue | Where | Impact | Improvement |
|---|---|---|---|
| Replaced photos stay until deletion | `resumeController.updateResume` | storage, retention | delete the previous id on replace |
| Save errors hidden | `ResumeBuilder.jsx` | hard to diagnose | show `getErrorMessage` |
| Manual `Authorization` headers duplicate the interceptor | builder, dashboard | noise | remove |
| `password` not `select: false` | `models/user.js` | easy to leak in new code | hide it and select explicitly |
| Three lint warnings (hook dependencies) | frontend pages | possible stale closures | fix dependencies |
| Emails not normalised | user schema | duplicate accounts by case | lower-case with a data migration |
| Resume shape repeated in four places | see section 18 | drift | keep section 21 checklist |
| No browser tests in the repository | frontend | UI regressions | add end-to-end tests |
| Older documents partly stale | `docs/MEASUREMENTS.md` test counts and "not tested" notes | confusion | re-measure and update |
| No graceful shutdown | `server.js` | dropped requests on redeploy | handle `SIGTERM` |

## 25. Glossary

**Analyzer:** the Python service. **Bullet:** one line of a description. **Finding:** one rule result with a message and suggestions. **Lite mode:** analyzer without spaCy. **Session:** one signed-in device. **Access / refresh token:** short-lived proof / single-use renewal. **Decoy questions:** stand-ins for unknown emails. **Public resume:** readable by anyone with the link. **Desk and paper:** the visual theme (green background, light sheet).

## 26. Local development setup

Needs Node >= 20.19, Python 3.11 or newer, and a MongoDB instance or Atlas cluster.

```bash
npm install && npm run install:all        # root and both apps
cp backend/.env.sample backend/.env       # fill MONGODB_URI and JWT_SECRET
echo 'VITE_BASE_URL=http://localhost:3000' > frontend/.env
npm run setup:analyzer                    # once: analyzer/.venv and its packages
npm run dev                               # API 3000, app 5173, analyzer 8000
```

Feedback needs `ANALYZER_URL=http://localhost:8000` and an `ANALYZER_API_KEY` in `backend/.env`. `scripts/dev-analyzer.mjs` runs the venv's Python directly, passes it the `ANALYZER_*` values from that file and reloads on changes in `analyzer/app`. It skips the analyzer when it is switched off or remote. A failure is printed and the other two processes keep running. If the project folder is renamed, delete `analyzer/.venv` and run setup again.

No migrations or seed data exist.

## 27. Build and deployment architecture

`npm run build` in `frontend/` writes static files to `dist/`. The API and analyzer run from source. Full steps and the checklist are in `docs/DEPLOYMENT.md`.

```mermaid
flowchart LR
  GH["GitHub"] --> CI["Actions"]
  GH --> V["Vercel: root frontend"]
  GH --> RA["Render: root backend"]
  GH --> RN["Render: root analyzer"]
  RA --> AT[("Atlas")]
```

`render.yaml` defines both Render services and a shared generated key; `vercel.json` rewrites all paths to `index.html` and sets headers. Deploy analyzer, then API, then frontend, then add the frontend origin to `CORS_ORIGINS`. There is no scripted release or rollback; use the host's previous-deploy feature. **Unverified:** none of this has been run on the hosts.

## 28. Infrastructure and production environment

Planned: Vercel (static), two Render free web services, MongoDB Atlas, optional ImageKit and AI provider. All traffic between them is HTTPS over public addresses. Health checks: `/health` on both services (the API's reflects the database). Free Render services sleep when idle, so the first request can be slow and two services may wake one after the other. No containers, load balancer or infrastructure code beyond `render.yaml`.

## 29. Testing and quality assurance

| Suite | Scope | Result on 30 December 2026 |
|---|---|---|
| Jest + Supertest (`backend/tests`) | API with models, AI and ImageKit replaced by stand-ins | 222 passed, 2 skipped |
| pytest (`analyzer/tests`) | rules, keywords, API, in spaCy and lite modes | 116 passed |
| End to end (`analyzer.e2e.test.js`) | real analyzer; runs when `ANALYZER_E2E_URL` is set | the 2 skipped above |
| `check:reset` | account flows against a running API and real database | run by the owner |

`setupEnv.js` sets test variables and disables rate limits; `mockSession.js` treats every session as live and every account as under the resume cap. New tests stub model methods with `jest.spyOn`. CI runs tests, lint, build and the end-to-end job; separate workflows audit dependencies, run CodeQL and scan for secrets (**Unverified** on GitHub). There is no formatter configuration or type checking.

**Gaps:** real MongoDB queries and indexes, a real AI provider and ImageKit, React components, and deployed headers.

## 30. Development commands

| Command (from) | Purpose | Verified |
|---|---|---|
| `npm run install:all` (root) | Install both apps | no |
| `npm run dev` (root) | Run API, app and analyzer | by owner |
| `npm start` (backend) | Run API without reload | yes |
| `npm test` (root or backend) | Jest | yes |
| `npm run check:reset` (backend) | Live account check; creates and deletes one account | by owner |
| `npm run lint`, `npm run build` (frontend) | Lint, build | yes, Linux |
| `npm run preview` (frontend) | Serve the build | no |
| `python -m pytest -q` (analyzer) | Analyzer tests | yes |
| `python scripts/measure.py` (analyzer) | Memory and latency, Linux only | 21 December |
| `python scripts/before_after.py` (analyzer) | Regenerate examples | no |
| `npm audit --omit=dev` | Dependency check | yes |

## 31. Background processing and events

None: no workers, queues, schedulers or webhooks in the application. The only automatic jobs are MongoDB's session expiry and the weekly GitHub audit and CodeQL runs.

## 32. Observability and monitoring

Logs go to standard output (the host keeps them). Security events are JSON lines with `type: "security"`: sign-up, sign-in results, rejected tokens and sessions, refresh reuse, recovery steps, password change, rate limits, rejected uploads, resume cap, account deletion. Faults print the method, path and error. There are no metrics, tracing, alerting or error reporting service. To investigate, search the host's logs by `event` or `userId`, and check `/health` and `/api/features`.

## 33. Debugging and troubleshooting

| Symptom | Likely cause | Check or fix |
|---|---|---|
| "Invalid environment configuration" | `.env` missing, elsewhere or UTF-16 | read the hint printed below it |
| "Could not connect to MongoDB" | URI, Atlas network access, unencoded password | fix and restart |
| Browser CORS error | origin not listed exactly | `CORS_ORIGINS` |
| Every request blocked on the deployed site | CSP `connect-src` or wrong `VITE_BASE_URL` | console; rebuild |
| Signed out unexpectedly | 7 days passed, password changed, token reuse | log events |
| 429 while testing | limiter | wait, or restart locally |
| Feedback unavailable | analyzer asleep, key mismatch, URL | analyzer `/health`, API logs |
| AI buttons disabled | no key or model, or `AI_ENABLED=false` | `/api/features` |
| AI import fails | provider lacks JSON mode | `AI_JSON_MODE=false` |
| Photo upload 503 | no ImageKit key | set it |
| "Failed" on save | validation or limit | response body in Network tab |
| `npm ci` fails in CI | lock file out of date | `npm install`, commit the lock file |
| `No module named pytest` | packages not in the active venv | recreate `.venv` |

## 34. Known limitations and unresolved questions

- Not yet deployed: `render.yaml`, `TRUST_PROXY`, headers, free-tier memory and cold starts are unverified.
- GitHub Actions results have not been seen by this document's author.
- No AI provider has been chosen or tried.
- `CONTACT_EMAIL` in `frontend/src/config/site.js` is empty, so there is no private channel for data requests.
- Printing was checked only in Chromium with one template; entries can split across pages.
- Not inspected line by line: the six template components, some section-form markup, and third-party packages.

## 35. Future architecture and extension points

Safe seams: `services/aiProvider.js` (providers), `analyzer/app/rules` (rules), `components/templates` (designs), `/api/features` (optional features). Handle with care: token format and `protect` (changes sign everyone out), the analyzer response shape (bump versions and update the UI together), and the database name and field names (need a migration). Running more than one API instance first needs a shared rate-limit store.

## 36. Documentation maintenance

Update this file in the same commit as the change: routes (10), models (8, 9), settings (14), auth or security (7, 16), deployment (27, 28), tests or commands (29, 30). Re-check diagrams when an arrow changes, and date any measured number.
