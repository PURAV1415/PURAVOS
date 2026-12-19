# PURAV.OS — Progress Log

> Last updated: 2026-12-19
> Workspace root: `C:\Users\Purav\OneDrive\Desktop\PORTFOLIO` (PURAV-OS monorepo)

---

## Status at a glance

| Area | Status | Evidence |
| --- | --- | --- |
| Backend (Spring Boot 4.2.1 / Java 21 / MySQL 8 / Flyway) | ✅ Complete | `mvn -B test` → **75 tests, 0 failures, 0 errors**; `mvn -DskipTests package` → `backend/target/purav-os-backend-1.0.0.jar` |
| Real MySQL 8.4 smoke test | ✅ Passed | Flyway V1+V2+V3 applied, owner-supplied content verified, auth/CSRF/CRUD/contact flow via `curl.exe` on `localhost:3307` / `:8080` |
| Frontend (React 19 / TS / Vite 8 / Tailwind 4 / Framer Motion) | ✅ Complete | `npx tsc --noEmit` clean; `npm run build` succeeds; **95 Vitest tests across 11 files pass** |
| Live browser end-to-end check | ✅ Passed | Chromium (in-app browser) against Vite dev (`:5173`) + real backend/MySQL: terminal → `whoami` → glitch → portfolio (5 cards in order, no offline banner), admin login, project create + delete |
| Deployment & docs | ✅ Complete | `.gitignore`, `.env.example`, `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` + `nginx.conf`, `frontend/vercel.json`, `frontend/public/_redirects`, `README.md`, `PROGRESS.md` |
| Docker Compose build & run | ✅ Passed | `docker compose up -d --build` built `purav-os-backend` and `purav-os-frontend`; MySQL 8.4 healthy, backend started with Flyway V1+V2+V3, Nginx frontend healthy on `http://localhost:3000`; updated content verified through the Nginx `/api` proxy |
| Git repository | ⚠️ Not initialized | No `.git` exists and no commit was requested/made |

---

## What was built

### Backend — `backend/`

Spring Boot **4.2.1**, Java **21**, Maven.

- **Starters / libraries:** `spring-boot-starter-webmvc`, `-data-jpa`, `-security`, `-validation`, `-cache`, `-actuator`, `-flyway`, `flyway-mysql`, `mysql-connector-j`, `springdoc-openapi-starter-webmvc-ui` **3.3.0**; tests: `spring-boot-starter-test`, `-webmvc-test`, `-security-test`, H2 (test scope).
- **Persistence:** entities `Profile`, `Skill`, `Project` (`@ElementCollection project_technologies`), `Experience` (+ `ExperienceType` enum `LEADERSHIP`/`TRAINING`), `Achievement`, `ContactMessage`, `Admin`; Spring Data JPA repositories; mappers DTO ↔ entity.
  - Legacy date fields on `Experience`/`Achievement` are stored as free-text strings (year granularity, may be null).
  - `spring.jackson.datatype.enum.read-unknown-enum-values-as-null=true` so unknown enum values deserialize to null and Bean Validation returns `400` with `fieldErrors` (instead of a parse error).
- **Migrations:** `V1__init_schema.sql` (tables + constraints), `V2__seed_portfolio_data.sql` (original idempotent seed, kept byte-for-byte unchanged so existing databases keep a valid Flyway checksum), `V3__update_portfolio_content.sql` (owner-supplied final content; guarded `UPDATE`s only touch rows that still hold the original seeded values, so admin-managed edits are never overwritten; project technologies are inserted before the project rows are updated). Flyway owns schema; `spring.jpa.hibernate.ddl-auto=none`.
- **Services:** `ProfileService`, `SkillService`, `ProjectService` (public ordering: SyllabusAce/featured first, PREEMINENT always last; duplicate slug checks; CRUD), `ExperienceService`, `AchievementService`, `ContactService` (sanitisation, validation, in-memory per-client rate limit), `DashboardService`, `AdminAuthService`.
- **Public API caching:** `@Cacheable` on public reads, `@CacheEvict(allEntries)` on admin mutations (cache names: `profile`, `skills`, `projects`, `project`, `experiences`, `achievements`).
- **REST controllers:**
  - Public: `ProfileController`, `SkillController`, `ProjectController`, `ExperienceController`, `AchievementController`, `ContactController`, `CsrfController` (all under `/api`).
  - Admin auth: `AdminAuthController` (`/api/admin/auth/login`, `/logout`, `/me`).
  - Admin data: `AdminDashboardController`, `AdminProfileController`, `AdminProjectController`, `AdminSkillController`, `AdminExperienceController`, `AdminAchievementController`, `AdminMessageController` (all under `/api/admin/**`).
- **Security (`SecurityConfig`, `SpaCsrfTokenRequestHandler`, `RestAuthenticationEntryPoint`, `RestAccessDeniedHandler`, `AdminUserDetailsService`, `JsonEscaper`):**
  - BCrypt password hashing; sessions via `IF_REQUIRED` + `PURAVOS_SESSION` **HttpOnly** cookie; session fixation protection; `SameSite`/`Secure` configurable per profile.
  - Cookie-based CSRF (`CookieCsrfTokenRepository.withHttpOnlyFalse()`) with raw token shared between `GET /api/csrf` JSON, `XSRF-TOKEN` cookie and `X-XSRF-TOKEN` header; CSRF ignored only for `POST /api/contact`.
  - Public GETs + `/api/csrf` + `/api/contact` + login/logout + actuator health/info + OpenAPI/Swagger permitted; `/api/admin/**` requires role `ADMIN`; CORS restricted to `CORS_ALLOWED_ORIGINS` with credentials.
  - `AdminBootstrap` creates the first admin **only when `admins` is empty**, using `ADMIN_USERNAME` / `ADMIN_PASSWORD` (username `[A-Za-z0-9._-]{3,60}`, password ≥ 10 chars); otherwise logs a warning and skips. Existing admins are never overwritten.
  - No hardcoded passwords; no stack traces exposed (`server.error.include-* = never`, including `application-prod.properties`).
- **Config:** `application.properties` (env-driven defaults), `application-dev.properties`, `application-prod.properties` (mandatory `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGINS`; secure cookies default `SameSite=None; Secure`; API docs toggled by `API_DOCS_ENABLED`).
- **Errors:** `GlobalExceptionHandler` returns a uniform JSON `ErrorResponse` (`message`, optional `fieldErrors`) with appropriate 400/401/403/404/409/429/500 statuses.
- **Tests (8 classes, 75 tests):** `PortfolioApplicationTests` (5), `RepositoryTest` (5, H2 + Flyway V1/V2/V3), `ContactServiceTest` (8), `ProjectServiceTest` (10), `HttpUrlValidatorTest` (13), `AdminBootstrapTest` (5), `PublicApiIntegrationTest` (11), `AdminSecurityIntegrationTest` (18 — full auth/CSRF/session + CRUD/validation/contact-inbox/logout flows).

### Frontend — `frontend/`

React **19.3.1**, TypeScript, Vite **8.4.4**, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, React Router 7, Axios, Lucide React.

- **Structure:** `src/types`, `src/utils` (`cn`, `motion`, `format`, `validation`, `offlineSnapshot`, `terminalCommands`), `src/services` (`api`, `publicService`, `authService`, `adminService`), `src/context` (`AuthContext`, `ToastContext`), `src/hooks` (`useTerminal`, `usePortfolioData`, `useActiveSection`), `src/components/terminal`, `animations`, `layout`, `sections`, `icons/BrandIcons`, `src/admin`, `src/pages`, `src/test`.
- **Terminal:** in `Terminal.tsx` / `useTerminal.ts`: boot typing sequence, welcome, 11 commands (`help, whoami, about, skills, projects, experience, socials, contact, clear, date, enter`), case-insensitive parsing, ↑/↓ history, Tab autocomplete (single match fills; multiple shows options), busy state, **Skip Intro** and **Enter Portfolio** buttons. Uses direct API (`publicApiDirect`) so outages show "Service unavailable" + local-command hint; never fabricates project data and retries on the next attempt (successful reads memoized per session). Re-themed from green CRT to the portfolio's dark-navy + blue/cyan/violet palette (blue prompt/cursor/primary button, sky/cyan/violet line kinds, matching glitch overlay); verified visually at `http://localhost:3000`.
- **Glitch transition:** RGB-split/slice overlay `GlitchTransition.tsx`; durations `720ms` normal / `160ms` reduced motion / `40ms` & `20ms` under Vitest (`utils/motion.ts`).
- **HomePage stage machine:** `terminal → glitch → portfolio`; Skip Intro goes straight to portfolio; Navbar reopens a fresh terminal; `OfflineBanner` shown only when settled and worst-case `source !== 'network'` (cache timestamp or bundled snapshot labelled).
- **Sections:** `HeroSection`, `AboutSection`, `SkillsSection` (grouped by category), `ProjectsSection` (featured SyllabusAce card first with verified-fact chips only; others grid; PREEMINENT last; placeholders marked with dashed amber style; missing links rendered as “GitHub not added yet” / “Live demo not added yet”; expandable details), `ExperienceSection` (leadership/training timeline + achievements), `ContactSection` (mirrors server validation, maps server `fieldErrors`, status announcements, offline warning + copy email), `Footer`, `Navbar` (active-section tracking, terminal shortcut, admin link), `BackgroundFx`, `CustomCursor`.
- **Admin:**
  - `AdminLoginPage.tsx` — validation, password visibility toggle, server error display (copy does **not** claim login rate limiting), redirects authenticated users and returns to `location.state.from`.
  - `ProtectedRoute.tsx` — loading state while `/me` is checked; anonymous → `/admin/login` with `state.from`.
  - `AdminDashboard.tsx` — header with user + Sign out + View portfolio; section nav; panels:
    - `AdminOverview.tsx` (live stats cards + inbox status + quick actions),
    - `ProjectsPanel.tsx` (paginated; create/edit modal with auto-slug until touched, technologies parsing, URL/order/featured/active fields; validation error mapping; delete confirm),
    - `SkillsPanel.tsx` (grouped list, create/edit/delete),
    - `ExperiencePanel.tsx`, `AchievementsPanel.tsx` (CRUD modals + delete confirm),
    - `MessagesPanel.tsx` (All/Unread/Read filter, pagination, opening marks read via `PATCH /read`, detail modal, `mailto:` reply, delete confirm layered above detail),
    - `ProfilePanel.tsx` (all profile fields, dirty tracking, reset, save, last-updated).
  - Shared `Modal`, `ConfirmDialog`, `fields.tsx`, `ui.tsx`, `useAdminError.ts` (401 → `expire()` → login via `ProtectedRoute`).
- **Data sourcing (`publicService.ts`):** `{ data, source: 'network' | 'cache' | 'offline', cachedAt? }` with `localStorage` cache (`purav-os:cache:v1:*`) then bundled `offlineSnapshot.ts`. Aborted requests re-throw; malformed payloads fall back; live network data gets no banner.
- **API client (`api.ts`):** Axios instance with `withCredentials`, one cached CSRF token fetched via `GET /api/csrf`, auto `X-XSRF-TOKEN` on mutations except `/contact`, one-time token refresh + retry on CSRF-related `403`, error helpers (`getErrorMessage`, `getFieldErrors`, `isUnauthorized`, `isNetworkError`, `isCanceled`), CSRF cleared after login/logout (`authService`).
- **Frontend tests — 95 passing across 11 files:**
  - `utils/terminalCommands.test.ts` (14)
  - `components/terminal/Terminal.test.tsx` (11)
  - `components/animations/GlitchTransition.test.tsx` (3)
  - `pages/HomePage.test.tsx` (6)
  - `components/sections/ProjectsSection.test.tsx` (9)
  - `components/sections/ContactSection.test.tsx` (6)
  - `services/publicService.test.ts` (7)
  - `services/api.test.ts` (7)
  - `admin/AdminLoginPage.test.tsx` (8)
  - `admin/AdminDashboard.test.tsx` (10)
  - `utils/format.test.ts` (14 — format helpers + `validateContactForm` rules)
  - Support files: `src/test/setup.ts` (jest-dom, jsdom mocks incl. reduced-motion `matchMedia`), `src/test/utils.tsx` (`apiError`, `renderWithToast`, `renderWithRouter`), `src/test/fakeApi.ts`.

### Deployment & repository files

- `docker-compose.yml` — `mysql:8.4` (healthcheck, named volume, host port `${MYSQL_PORT:-3306}`), `backend` (build `./backend`, `SPRING_PROFILES_ACTIVE=prod`, DB/CORS/cookie/rate-limit env, depends on healthy MySQL, host port `${BACKEND_PORT:-8080}`), `frontend` (build `./frontend` with `VITE_API_BASE_URL=/api`, host port `${FRONTEND_PORT:-3000}` → Nginx :80).
- `backend/Dockerfile` — multi-stage Maven 3.9 / Eclipse Temurin 21 build → Temurin 21 JRE runtime as non-root `puravos` user, `JAVA_OPTS` support.
- `frontend/Dockerfile` — Node 22 Alpine build → `nginx:1.27-alpine` serving `dist`; `frontend/nginx.conf` provides SPA fallback, gzip, security headers, immutable `/assets/` caching, and `/api/` reverse proxy to `backend:8080` (preserving cookies/CSRF headers, `X-Forwarded-*`).
- `frontend/vercel.json` (SPA rewrites + cache/security headers) and `frontend/public/_redirects` (Netlify).
- `.env.example` (all Compose/local variables with placeholders; no real secrets), `.gitignore` (ignores `.env`, build output, logs, IDE files, `.github/modernize/`), backend/frontend `.dockerignore`.
- `README.md` — features, layout, quick start (Compose + local), env var tables, admin/security model, API reference, seed/placeholder policy, frontend behaviour, testing, deployment (single-host Compose and split Vercel/Render/managed MySQL), checklist, known limitations.
- `PROGRESS.md` — this file.

---

## Verification runs (actual results)

### 1. Backend unit + integration tests

```
cd backend; mvn -B -ntp test
Tests run: 75, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```
Per class (last run): `AdminSecurityIntegrationTest` 18, `PublicApiIntegrationTest` 11, `PortfolioApplicationTests` 5, `RepositoryTest` 5, `ContactServiceTest` 8, `ProjectServiceTest` 10, `HttpUrlValidatorTest` 13, `AdminBootstrapTest` 5.

### 2. Backend package

```
cd backend; mvn -B -DskipTests package
→ backend/target/purav-os-backend-1.0.0.jar
```

### 3. Real MySQL 8.4 smoke tests

**Earlier session (auth/CRUD/contact flows):**

- MySQL container `purav-os-mysql` (`mysql:8.4`) on host port `3307`, DB `purav_os`, user `purav`.
- Backend run with `SPRING_PROFILES_ACTIVE=dev`, env DB URL/user/password, `ADMIN_USERNAME=purav_admin`, `ADMIN_PASSWORD=LocalDev#2026!` (dev-only local credential, not in source). Bootstrapped admin id 1.
- Verified via `curl.exe`: Flyway V1+V2 success; 5 tables of content present; `GET /api/projects` order `syllabusace, semantic-plagiarism-detection-agent, argumentor-ai, event-management-system, preeminent`; `GET /api/csrf` → 36-char token; login `200` + session rotation; mutation without CSRF → `403`; create → fetch → delete project OK; `POST /api/contact` → `201`; admin message list/mark-read/delete OK; logout → `200`, `/me` → `401`. Smoke records cleaned up afterwards.

**Content update (`V3__update_portfolio_content.sql`) on the same MySQL 8.4 database:**

- The compose database already had V1+V2 applied (original placeholder seed). `V2__seed_portfolio_data.sql` was kept byte-for-byte identical (checksum unchanged); V3 then performed the content upgrade.
- V3 ran on the MySQL container, and the backend container then started, re-ran V3 against the already-updated rows as a no-op (every guard held) and recorded it `success=1` in `flyway_schema_history` (versions 1, 2, 3 all successful).
- Verified through the Nginx reverse proxy on `http://localhost:3000/api/**`: 5 projects in the required order with the owner-supplied descriptions, 31 technology rows (6/5/5/9/6), SyllabusAce featured with links `PURAV1415/SyallabusAce` + `syallabyus-ace.vercel.app`, Semantic Plagiarism Detection Agent with no GitHub/demo URLs, PREEMINENT with its GitHub/demo links, `Top 12 – HYP 7.0` (not 8.0), profile college `Hyderabad Institute of Technology and Management (HITAM)` with the new About paragraph, all four experiences and achievements, and Unicode en/em dashes preserved.
- The Nginx-served JS bundle contains the new SyllabusAce description and no `Editable placeholder` strings.
- Note: the local compose `.env` has an `ADMIN_PASSWORD` shorter than the 10-character minimum, so the backend logs a bootstrap-skipped warning and no admin is created in that local stack (the `admins` table is empty; use a 10+ character password in `.env` to bootstrap an admin).

### 4. Frontend tests / typecheck / build

```
cd frontend
npx vitest run --maxWorkers=3   →  Test Files 11 passed (11), Tests 95 passed (95)
npx tsc --noEmit                →  clean
npm run build                   →  tsc --noEmit && vite build
   dist/index.html                   0.78 kB │ gzip:   0.45 kB
   dist/assets/index-BvNiIcsX.css   69.91 kB │ gzip:  12.97 kB
   dist/assets/index-Bc-WAWbW.js   625.31 kB │ gzip: 196.06 kB
```
Note: an earlier full-suite invocation was launched while the Docker build was saturating the machine and Vitest could not start its worker forks (environment resource issue, no test ran). After cancelling the Docker build, the suite ran clean; the 95-test count is from the run after the content update (ProjectsSection gained the seeded-content/real-links test).

### 5. Live browser end-to-end check (real backend + MySQL, Vite dev server)

- `npm run dev` on `http://localhost:5173`; backend on `:8080` with real MySQL on `:3307`.
- Terminal boot completed (`[ OK ] System ready`, `HELLO, I'M PURAV.`). Typed `whoami` → live data `Purav M Asher` / profile from API.
- Typed `enter` → glitch overlay appeared → portfolio loaded: 5 project cards in order `syllabusace, semantic-plagiarism-detection-agent, argumentor-ai, event-management-system, preeminent`; no offline banner (live network); H1 shown.
- `/admin` → redirected to login form. Signed in as `purav_admin` → dashboard showed live stats (projects 5, 5 published · 0 hidden; skills 12; experience 4; achievements 4; unread messages 0) at `/admin/dashboard`.
- Projects panel listed 5 projects; created “Live Smoke Test Project” (auto slug `live-smoke-test-project`, technologies `React, Spring Boot`) → success toast + listed; deleted via confirmation dialog → success toast, row removed, dialog closed. Public API afterwards confirmed exactly 5 projects (test data cleaned up).
- Only console errors during the whole session: expected `401` responses from `GET /api/admin/auth/me` when anonymous (initial portfolio load before login).

### 6. Compose validation

```
docker compose --env-file .env.example config --quiet   → exit 0 (COMPOSE_CONFIG_OK)
```

### 7. Docker Compose build & run — verified

- `docker compose up -d --build` built both images (`purav-os-backend`, `purav-os-frontend`) and brought the stack up: `purav-os-mysql-1` (`mysql:8.4`, healthy, host port 3307), `purav-os-backend-1` (Spring Boot `prod` profile, started successfully, Flyway V1+V2+V3 all successful), `purav-os-frontend-1` (Nginx, healthy, host port 3000).
- Verified the updated portfolio content through the Nginx `/api` proxy on port 3000 (see section 3).
- The stack was left running on `http://localhost:3000` (stop with `docker compose down`; data persists in the `purav-os-mysql-data` volume).

---

## Blockers / open items

1. **Remaining content gaps** (left empty deliberately — see README "Content, seed data & placeholders"): real screenshots (`projects.image_url` for all 5), profile photo URL (`profiles.photo_url`), exact dates for HHC Hackathon Club – Co-lead, Full Stack Development Training, 3rd Prize – Frost AI and Top 12 – HYP 7.0. Confirm the GitHub repo rename for SyllabusAce (`SyallabusAce`), the Firebase wording in its stack, PREEMINENT's Prisma `postgresql` vs MySQL discrepancy, and Semantic Plagiarism Detection Agent's unverified technology list.
2. **No git repository initialized / no commit made** (out of scope so far; `.gitignore` is ready).
3. **Login rate limiting is not implemented** (only contact form is; in-memory per instance). Login page copy is accurate — do not add such claims unless implemented.
4. **Local services:** the Compose stack (`purav-os-mysql-1`, `purav-os-backend-1`, `purav-os-frontend-1`) is running from the final images on host ports 3307 / 8080 / 3000; stop it with `docker compose down`. The earlier standalone `purav-os-mysql` container and Vite dev server are stopped. The compose `.env` admin password is below the 10-character minimum, so no admin exists in the compose DB yet — set a 10+ character `ADMIN_PASSWORD` in `.env` and restart the backend while `admins` is empty to bootstrap one.
5. **No email delivery** (contact inbox + `mailto:` reply only); **no password-reset UI**; **cache is in-process** (per replica).
6. jsdom 31.3.0 prints an `EBADENGINE` warning against Node 22.20.0, but all tests pass.

---

## Useful commands

```powershell
# Backend
cd backend
mvn -B test
mvn -B -DskipTests package
java -jar target/purav-os-backend-1.0.0.jar          # needs DB env / running MySQL

# Frontend
cd frontend
npm install
npm run dev              # http://localhost:5173
npm run test             # vitest run (95 tests)
npm run typecheck
npm run build            # dist/

# Compose
docker compose --env-file .env.example config --quiet
Copy-Item .env.example .env   # edit placeholders
docker compose up -d --build
```

---

## Suggested next tasks

1. Confirm the remaining open content items (screenshots, photo URL, four dates, SyllabusAce repo/stack wording, PREEMINENT database provider, Semantic Plagiarism stack) and add them via `/admin` or a follow-up migration — do not edit `V2` (checksum); use a new migration or admin edits.
2. Run `git init`, commit the monorepo (verify `.env` and `.github/modernize/` stay ignored).
3. Optional hardening: add login throttling (reverse proxy or app-level) and a shared rate-limit/cache store if deploying multiple backend replicas; add password change/reset capability if the owner needs self-service.
4. Optional: repeat the in-browser walkthrough against the Compose URL `http://localhost:3000` (the earlier Chromium check used the Vite dev server; the Compose API/content was verified via the Nginx proxy).
