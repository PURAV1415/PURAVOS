# PURAV.OS - Progress Log

> Last updated: 2026-12-19
> Repository: `https://github.com/PURAV1415/PURAVOS` (branch `main`, initial commit `79edb97`)
> Workspace root: `C:\Users\Purav\OneDrive\Desktop\PORTFOLIO`

---

## Status at a glance

| Area | Status | Evidence (last verified 2026-12-19) |
| --- | --- | --- |
| Backend (Spring Boot 4.2.1 / Java 21 / MySQL 8 / Flyway) | Complete | `mvn -B -ntp test` → **89 tests, 0 failures, 0 errors**; not deployed to production |
| Database migrations & seed | Complete | Real MySQL 8.4 via Compose: Flyway **V1-V5** all `success=1`; 5 projects, 31 technology rows, 4 experiences, 4 achievements; volumes preserved |
| Frontend (React 19 / TS / Vite 8 / Tailwind 4 / Framer Motion) | Complete | `npx vitest run --maxWorkers=3` → **11 files, 95 tests passed**; `npx tsc --noEmit` clean; `npm run build` succeeds |
| Docker Compose (local/production-like) | Verified | `docker compose up -d --build` → `mysql`, `backend`, `frontend` all **healthy**; `http://localhost:3000`, `/api` proxy and `/actuator/health` respond |
| Live browser check | Verified | In-app Chromium at `http://localhost:3000`: terminal → portfolio; 5 project cards in order; CSP active, no CSP violations; only expected anonymous `401` on `/api/admin/auth/me` |
| Security / production audit | Complete | [`PRODUCTION_AUDIT.md`](PRODUCTION_AUDIT.md), fixes applied in working tree; see below |
| Deployment preparation | Templates ready | [`DEPLOYMENT.md`](DEPLOYMENT.md), [`PRODUCTION_ENV.example`](PRODUCTION_ENV.example), `README.md`, `.env.example`; no cloud deployment performed |
| Git state | Initial commit pushed; audit changes pending | `origin` = `https://github.com/PURAV1415/PURAVOS.git`; HEAD `79edb97`; current audit fixes are uncommitted working-tree changes for owner review |

---

## What is built

### Backend - `backend/`

Spring Boot **4.2.1**, Java **21**, Maven.

- **Starters / libraries:** `spring-boot-starter-webmvc`, `-data-jpa`, `-security`, `-validation`, `-cache`, `-actuator`, `-flyway`, `flyway-mysql`, `mysql-connector-j`, `springdoc-openapi-starter-webmvc-ui` **3.3.0**; tests: `spring-boot-starter-test`, `-webmvc-test`, `-security-test`, H2 (test scope).
- **Persistence:** entities `Profile`, `Skill`, `Project` (`@ElementCollection project_technologies`), `Experience` (+ `ExperienceType` enum `LEADERSHIP`/`TRAINING`), `Achievement`, `ContactMessage`, `Admin`; Spring Data JPA repositories; DTO/entity mappers.
- **Migrations:**
  - `V1__init_schema.sql` - tables + constraints.
  - `V2__seed_portfolio_data.sql` - original idempotent seed, kept byte-for-byte unchanged for Flyway checksum stability.
  - `V3__update_portfolio_content.sql` - owner-supplied content; guarded updates only touch rows that still hold original seeded values.
  - `V4__correct_preeminent_database.sql` - guarded update of PREEMINENT's seeded chip from `MySQL` to `PostgreSQL`, matching its public repository's current `prisma/schema.prisma` (PostgreSQL/Supabase). PREEMINENT itself was not modified.
  - `V5__training_timeline_clarification.sql` - records that the Full Stack Development Training took place during semesters 2-1 and 2-2 (calendar dates remain `NULL`).
  - Flyway owns the schema; `spring.jpa.hibernate.ddl-auto=none`.
- **Services:** `ProfileService`, `SkillService`, `ProjectService` (public ordering: featured SyllabusAce first, PREEMINENT always last; duplicate slug checks; CRUD), `ExperienceService`, `AchievementService`, `ContactService` (sanitisation, validation, per-client in-memory rate limit), `DashboardService`, `AdminAuthService`; public reads cached with Spring Cache and evicted on admin mutations.
- **Security:**
  - BCrypt hashing (cost 12); session authentication with `PURAVOS_SESSION` **HttpOnly** cookie; session fixation protection; `SameSite`/`Secure` configurable.
  - Cookie CSRF (`XSRF-TOKEN` + `X-XSRF-TOKEN`) via `GET /api/csrf`; CSRF ignored only for `POST /api/contact`; login/logout are CSRF-protected.
  - `/api/admin/**` requires role `ADMIN`; public reads, `/api/csrf`, `/api/contact`, actuator health/info and (when enabled) OpenAPI/Swagger are public; everything else denied by default.
  - `AdminBootstrap` creates the first admin only while `admins` is empty; rejects usernames outside `[A-Za-z0-9._-]{3,60}`, passwords shorter than 10 characters, and `change-me...` placeholder passwords. Existing admins are never overwritten/reset from environment variables.
  - CORS origins parsed by `SecurityConfig.parseAllowedOrigins`: explicit `http(s)` origins only; empty values, wildcards, paths, queries, fragments, userinfo, non-http schemes and malformed placeholders fail startup.
  - Contact rate limiting keyed by `ClientIpResolver`: `X-Forwarded-For` is accepted only from a trusted proxy peer (default loopback + private ranges, configurable with `TRUSTED_PROXIES`); IPv4/IPv6 literals are parsed strictly without DNS lookups. Bundled Nginx overwrites `X-Forwarded-For`/`X-Real-IP` with `$remote_addr` for `/api/`.
  - API docs are disabled by default in the `prod` profile (`API_DOCS_ENABLED` default `false`); enabled for the local Compose stack via `.env`.
  - Error hygiene: uniform JSON `ErrorResponse`; `AccessDeniedException` → `403`; data-integrity conflict → `409`; stack traces/binding internals never exposed.
  - No login rate limiting is implemented; the login page does not claim any.
- **Tests (10 classes, 89 tests):** `PortfolioApplicationTests` (5), `RepositoryTest` (5, H2 + Flyway V1-V5), `ContactServiceTest` (8), `ProjectServiceTest` (10), `HttpUrlValidatorTest` (13), `AdminBootstrapTest` (6), `ClientIpResolverTest` (10), `SecurityConfigCorsTest` (3), `PublicApiIntegrationTest` (11), `AdminSecurityIntegrationTest` (18).

### Frontend - `frontend/`

React **19.3.1**, TypeScript, Vite **8.4.4**, Tailwind CSS v4, Framer Motion, React Router 7, Axios, Lucide React.

- **Terminal / glitch:** terminal boot sequence with 11 commands, history, Tab completion, Skip Intro / Enter Portfolio, and glitch transition. Styled in the portfolio's dark-navy + blue/cyan/violet palette (`index.css` tokens, `terminal/lineStyles.ts`); the 404 page and hero terminal accent use sky/cyan rather than green. Terminal calls the API directly so outages surface honestly instead of fabricating data.
- **Data sourcing (`publicService.ts`):** `{ data, source: 'network' | 'cache' | 'offline', cachedAt? }` with `localStorage` cache then bundled `offlineSnapshot.ts`; the offline snapshot now mirrors V4/V5 (`PostgreSQL`, training semesters).
- **Sections:** `HeroSection`, `AboutSection`, `SkillsSection`, `ProjectsSection` (featured SyllabusAce first, PREEMINENT last, real/missing link honesty, placeholder marking), `ExperienceSection`, `ContactSection` (honest copy — no invented reply-time promise), `Footer`, `Navbar`, `BackgroundFx`, `CustomCursor`.
- **Admin:** login page (validation, password toggle, server errors, no rate-limit claims), protected routes, dashboard overview, CRUD panels for projects/skills/experience/achievements, messages inbox (filters, mark read, detail, `mailto:` reply, delete), profile panel.
- **Build/hosting:** `frontend/vercel.json` (SPA rewrites + security headers/CSP), `frontend/public/_redirects`, `frontend/nginx.conf` (SPA fallback, `/api` proxy, security headers/CSP, immutable asset caching). Test fixture password in `AdminLoginPage.test.tsx` is a generic unit-test value unrelated to any real credential.
- **Frontend tests - 95 passing across 11 files:** `utils/terminalCommands.test.ts` (14), `components/terminal/Terminal.test.tsx` (11), `components/animations/GlitchTransition.test.tsx` (3), `pages/HomePage.test.tsx` (6), `components/sections/ProjectsSection.test.tsx` (9), `components/sections/ContactSection.test.tsx` (6), `services/publicService.test.ts` (7), `services/api.test.ts` (7), `admin/AdminLoginPage.test.tsx` (8), `admin/AdminDashboard.test.tsx` (10), `utils/format.test.ts` (14).

### Deployment & documentation files

- `docker-compose.yml` - `mysql:8.4` (healthcheck, named volume `purav-os-mysql-data`, host `${MYSQL_PORT:-3306}`), `backend` (build `./backend`, `prod` profile, healthcheck on `/actuator/health`, depends on healthy MySQL), `frontend` (build `./frontend` with `VITE_API_BASE_URL=/api`, waits for backend healthy, host `${FRONTEND_PORT:-3000}` → Nginx :80).
- `backend/Dockerfile` - Maven 3.9 / Temurin 21 build → Temurin 21 JRE runtime as non-root `puravos`, `JAVA_OPTS`.
- `frontend/Dockerfile` - Node 22 Alpine build → `nginx:1.27-alpine` serving `dist`.
- `.env.example` (Compose/local template; placeholders only; admin placeholder rejected by bootstrap), `.gitignore` (ignores `.env`, build output, logs, IDE files, `.github/modernize/`), backend/frontend `.dockerignore`.
- `README.md` (updated), `PRODUCTION_AUDIT.md` (audit findings and fixes), `DEPLOYMENT.md` (10-step production deployment guide), `PRODUCTION_ENV.example` (placeholders only), `PROGRESS.md` (this file).

---

## Verification runs (actual results)

### 1. Backend tests

```
cd backend; mvn -B -ntp test
Tests run: 89, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

Per class: `AdminBootstrapTest` 6, `SecurityConfigCorsTest` 3, `AdminSecurityIntegrationTest` 18, `PublicApiIntegrationTest` 11, `PortfolioApplicationTests` 5, `RepositoryTest` 5, `ClientIpResolverTest` 10, `ContactServiceTest` 8, `ProjectServiceTest` 10, `HttpUrlValidatorTest` 13.

### 2. Frontend tests / typecheck / build

```
cd frontend
npx vitest run --maxWorkers=3   →  Test Files 11 passed (11), Tests 95 passed (95)
npx tsc --noEmit                →  exit 0
npm run build                   →  built dist/ (index-L8F-mgLs.css, index-CrTPkEOk.js)
```

### 3. Docker Compose rebuild and health

- `docker compose up -d --build` rebuilt `purav-os-backend` and `purav-os-frontend`; the existing `purav-os-mysql-1` container and its named volume were kept (no `down -v`, no reset).
- `docker compose ps`: `purav-os-mysql-1` healthy (`3307→3306`), `purav-os-backend-1` healthy (`8080→8080`), `purav-os-frontend-1` healthy (`3000→80`).
- Backend log: Flyway `Migrating schema purav_os to version "4 - correct preeminent database"`, then version 5, `Successfully applied 2 migrations ... now at version v5`; Spring Boot started on port 8080.
- `GET http://localhost:8080/actuator/health` → `{"groups":["liveness","readiness"],"status":"UP"}`.
- `GET http://localhost:3000/` → `200` with `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Content-Security-Policy`, `Cache-Control: no-cache`.

### 4. Database and API content

- `flyway_schema_history`: versions 1-5 all `success = 1` (init schema, seed portfolio data, update portfolio content, correct preeminent database, training timeline clarification).
- 5 projects, 31 project technology rows; order via `GET /api/projects`: `syllabusace` (featured, links `PURAV1415/SyallabusAce` + `syallabyus-ace.vercel.app`), `semantic-plagiarism-detection-agent` (no repo/demo), `argumentor-ai`, `event-management-system` (no demo), `preeminent` (links + technologies `React, Vite, TypeScript, Express.js, Prisma ORM, PostgreSQL`).
- `image_url` and `photo_url` remain `NULL`; dates for HHC Co-lead, Full Stack Development Training, Frost AI and HYP 7.0 remain `NULL`. HYP 7.0 (not 8.0), SIH 2024/2025 internal selection wording, Frost AI 3rd Prize/GDG HITAM and training during semesters 2-1 and 2-2 verified via API and rendered page.
- `admins` has 1 row (`purav_admin`) with a BCrypt hash (`$2a$...`); the current local `.env` admin password (gitignored, not documented) logs in. The old exposed dev password returns `401` on login. One real contact message row remains; audit test rows were removed.

### 5. Security runtime checks (via Nginx on `http://localhost:3000`)

- `GET /api/csrf` issues a token; admin login with the current `.env` password → `200`; `GET /api/admin/auth/me` → `200`; login without `X-XSRF-TOKEN` → `403`; login with the old exposed dev password → `401`; login → `/api/csrf` → logout → `200` → `/auth/me` → `401`.
- Login response sets `PURAVOS_SESSION=...; Path=/; HttpOnly; SameSite=...` (value redacted; `Secure` is set by the `prod` cookie config over HTTPS).
- Contact rate limit with spoofed per-request `X-Forwarded-For` / `X-Real-IP` through Nginx: `201, 201, 201, 201, 201, 429` — spoofing did not bypass the limiter (Nginx overwrites forwarding headers).
- Temporary `prod`-profile probe container on the same MySQL network with `API_DOCS_ENABLED` unset and `CORS_ALLOWED_ORIGINS=https://portfolio.example.com`: health `200`; `/v3/api-docs` → `404`; `/swagger-ui/index.html` → `404`; allowed origin received `Access-Control-Allow-Origin: https://portfolio.example.com`; disallowed origin received no CORS header. Probe container removed afterwards. (Local Compose has `API_DOCS_ENABLED=true` in `.env`, so Swagger UI returns `200` on `:8080` locally.)
- Dependency review: `npm audit` → **0 vulnerabilities** (including dev); Maven runtime dependency tree reviewed (`Spring Boot 4.2.1`, `Flyway MySQL 12.11.0`, `mysql-connector-j 26.10.0`, `springdoc 3.3.0`). A separate full CVE scanner (e.g. OWASP dependency-check) was not run.

### 6. Live browser check

- Chromium opened `http://localhost:3000/`, terminal intro completed, **Enter Portfolio** loaded the portfolio.
- H1: `Hi, I'm Purav M Asher.`; 5 project cards in order `syllabusace → semantic-plagiarism-detection-agent → argumentor-ai → event-management-system → preeminent`; no offline banner; rendered text contains `HYP 7.0` (not `HYP 8.0`), `3rd Prize – Frost AI`, `semesters 2-1 and 2-2`, `PostgreSQL`, `SIH Internal Hackathon` internal wording; no `Editable placeholder`, no `day or two` / `1-2 days` reply-time claims.
- Only console error: expected anonymous `401` from `GET /api/admin/auth/me`; no CSP violations with the new headers.

---

## Security / audit summary

Full detail, severity and residual risks are in [`PRODUCTION_AUDIT.md`](PRODUCTION_AUDIT.md). Key fixes in this pass:

1. Removed the exposed development admin credential and sample DB passwords from `README.md`, `PROGRESS.md` and the frontend login test fixture (replaced with placeholders / generic test value). The old credential no longer works locally (`401`); it remains in the pushed initial commit `79edb97`, so it is treated as compromised and rotation steps are documented. Do not force-push history without explicit team decision.
2. Hardened `AdminBootstrap` to reject `change-me...` placeholder passwords in addition to the length check (plus test). `.env.example` uses a rejected placeholder; `PRODUCTION_ENV.example` leaves admin vars blank.
3. Fixed contact rate-limit client identification with `ClientIpResolver` + Nginx forwarding-header overwrite; removed framework-wide forwarding-header trust (`server.forward-headers-strategy=none`); runtime spoof test no longer bypasses the limit.
4. Defaulted `API_DOCS_ENABLED` to `false` in `prod` (verified `404` in a prod probe) and documented the local Compose `true` override.
5. Added backend healthcheck in Compose and made frontend wait for `backend` healthy.
6. Validated `CORS_ALLOWED_ORIGINS` strictly at startup (explicit `http(s)` origins, no wildcards/paths/placeholders) with tests.
7. Fixed OpenAPI/Swagger docs that named `JSESSIONID`; corrected to `PURAVOS_SESSION`.
8. Added/updated security headers and CSP in Nginx and Vercel; verified the SPA renders with CSP active.
9. Updated contact copy to remove unsupported reply-time promises.
10. Corrected PREEMINENT's stack chip to `PostgreSQL` via guarded Flyway `V4` (inspected public repo only; local MySQL option noted in docs).
11. Added training semester information via guarded Flyway `V5`.
12. Aligned 404 page accents to the sky/cyan palette.
13. Added `AccessDeniedException` → `403` and `DataIntegrityViolationException` → `409` handlers.
14. Updated docs and test counts; added `PRODUCTION_AUDIT.md`, `DEPLOYMENT.md`, `PRODUCTION_ENV.example`.

---

## Remaining gaps / open items

1. **Content still awaiting owner input** (intentionally `NULL`/not invented): real screenshots for all 5 projects (`projects.image_url`), profile photo URL (`profiles.photo_url`), exact dates for HHC Hackathon Club - Co-lead, Full Stack Development Training, 3rd Prize - Frost AI and Top 12 - HYP 7.0. Add via `/admin` or a new `V6__*.sql` migration (never edit V1-V5).
2. **Semantic Plagiarism Detection Agent** has no public repository; its supplied technology list (`Python, NLP, Ollama, Qwen, Semantic Analysis`) remains unverified.
3. **PREEMINENT** currently targets PostgreSQL (Supabase) in its repo; the portfolio now shows `PostgreSQL`. Its repo still contains a local MySQL option; if the owner prefers showing `MySQL` for local dev, add a migration and update docs accordingly.
4. **Compromised initial-commit credential:** rotation documented in `DEPLOYMENT.md`; local stack uses a new admin password; do not reuse the old value anywhere. If the repo history is ever rewritten, coordinate with the team (not done here).
5. **No login rate limiting** (only contact form is limited, in-memory per backend instance). Add login throttling at the reverse proxy/WAF for production; login copy does not claim it exists.
6. **No email delivery, no self-service password-reset UI, no public self-registration.** Contact replies use `mailto:`; admin rotation is via re-bootstrap or BCrypt hash update.
7. **Sessions, cache and rate limiting are in-memory** — run one backend instance or configure sticky sessions/shared store for multi-instance deployments.
8. **No production deployment performed.** Managed MySQL/Vercel/backend hosting accounts and real domains are owner-supplied; do not assume free-tier availability. Actual cloud configuration must be verified after deployment using `DEPLOYMENT.md` Step 9.
9. **Audit changes are uncommitted** in the working tree; commit/push after owner review (tests, build and Compose have been re-run on these changes).

---

## Useful commands

```powershell
# Backend
cd backend
mvn -B -ntp test
mvn -B -DskipTests package

# Frontend
cd frontend
npm install
npx vitest run --maxWorkers=3
npx tsc --noEmit
npm run build

# Compose (existing data volume preserved)
docker compose up -d --build
docker compose ps
docker compose logs backend --tail 80
docker compose down            # stops stack; never add -v unless you intend to delete data
```

---

## Suggested next steps

1. Review and commit the audit changes, then push `main` (initial commit already exists at `PURAV1415/PURAVOS`).
2. Rotate any deployment or personal account that ever used the old exposed dev credential, and remove `ADMIN_*` from any long-lived runtime environment after first bootstrap.
3. Supply the remaining content items (screenshots, photo, four dates, Semantic stack confirmation) and load them through `/admin` or a new migration.
4. Follow [`DEPLOYMENT.md`](DEPLOYMENT.md) to provision managed MySQL, deploy the backend over HTTPS, deploy the frontend to Vercel, and run the post-deploy verification checklist.
