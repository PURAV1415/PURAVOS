# PURAV.OS

An interactive developer portfolio for **Purav M Asher**: a terminal boot experience with a glitch transition into a full public portfolio, backed by a secured admin dashboard with real CRUD, session authentication and a contact inbox.

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion + React Router + Axios + Lucide
- **Backend:** Java 21 + Spring Boot 4.2 + Spring MVC + Spring Data JPA / Hibernate + Spring Security + Bean Validation + Flyway + MySQL 8 + Caffeine cache + Actuator + springdoc OpenAPI
- **Tests:** JUnit 6 (JUnit 5 API) + Mockito + MockMvc + H2 (MySQL mode), Vitest + React Testing Library + jest-dom
- **Production docs:** [`DEPLOYMENT.md`](DEPLOYMENT.md) (step-by-step deployment), [`PRODUCTION_AUDIT.md`](PRODUCTION_AUDIT.md) (pre-deployment audit + fixes), [`PRODUCTION_ENV.example`](PRODUCTION_ENV.example) (production environment template)

---

## Table of contents

1. [What is included](#what-is-included)
2. [Repository layout](#repository-layout)
3. [Quick start (Docker Compose)](#quick-start-docker-compose)
4. [Local development](#local-development)
5. [Environment variables](#environment-variables)
6. [Admin account & security model](#admin-account--security-model)
7. [API reference](#api-reference)
8. [Content, seed data & placeholders](#content-seed-data--placeholders)
9. [Frontend behaviour: terminal, offline fallback, admin](#frontend-behaviour-terminal-offline-fallback-admin)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Known limitations & notes](#known-limitations--notes)

---

## What is included

### Public portfolio (`/`)

- **Terminal intro** with typing boot sequence, glitch transition into the portfolio, and **Skip Intro** / **Enter Portfolio** fallbacks.
- **Commands:** `help`, `whoami`, `about`, `skills`, `projects`, `experience`, `socials`, `contact`, `clear`, `date`, `enter`.
  - Case-insensitive, command history with `↑` / `↓`, `Tab` autocomplete (lists options when ambiguous).
  - Works even when the backend is down: local commands (`help`, `clear`, `date`, `enter`) always work, while data commands show a friendly “Service unavailable” message instead of inventing data. Successful API reads are memoized per terminal session; failures are never cached, so the next attempt retries.
- **Portfolio sections:** Hero, About, Skills (grouped by category), Projects, Experience + Achievements timeline, Contact form, Footer.
- **Projects** are ordered with **SyllabusAce** first as the featured spotlight card and **PREEMINENT** always last (enforced server-side). SyllabusAce carries only the known facts (first hackathon-winning project, first deployed project, ~10–15 active users, personally used by Purav). Missing links are shown as “GitHub not added yet” / “Live demo not added yet” rather than fake URLs.
- **Contact form** with client-side validation mirroring the server, server field-error mapping, status feedback, and a warning/email-copy fallback when live sending may be unavailable.
- **Offline-aware data sourcing:** live API → `localStorage` cache → bundled offline snapshot. Any non-live content is clearly labelled with an `OfflineBanner` (cached timestamp or “offline snapshot — bundled reference content, not live API data”) and a **Retry live data** button. The banner is never shown for live data.
- **Accessibility & motion:** skip link, landmarks, focus styles, reduced-motion support, short glitch durations under reduced motion, custom cursor disabled on touch / reduced motion.

### Admin dashboard (`/admin`)

- Login at `/admin/login`; session verified via `GET /api/admin/auth/me`; protected routes redirect anonymous visitors to login and return them to the requested page afterwards.
- Panels with real authenticated API calls:
  - **Overview** — live counts (projects, skills, experience, achievements, messages, unread) + quick actions.
  - **Projects** — paginated list, create/edit modal, publish/hide toggle (`active`), featured toggle, technologies, optional URLs, delete confirmation.
  - **Skills** — grouped by category, create/edit/delete, visibility toggle.
  - **Experience** — leadership & training timeline entries, create/edit/delete.
  - **Achievements** — create/edit/delete.
  - **Messages** — filter (All / Unread / Read), paginated inbox, opening a message marks it read, detail view, reply-by-email link, delete confirmation.
  - **Profile** — edit all public profile fields with dirty tracking, reset, save.
- A `401` from any admin call expires the local session and returns the admin to the login screen.
- Server-side validation errors are mapped back onto the matching form fields.

### Backend

- REST API under `/api`, Flyway migrations (`V1` schema, `V2` seed, `V3` owner-supplied content update, `V4` PREEMINENT database correction, `V5` training timeline clarification), MySQL 8 for runtime, H2 (MySQL compatibility mode) for tests.
- Central `@RestControllerAdvice` error handling with a consistent JSON error body; stack traces are never included (`server.error.include-* = never`).
- Public read endpoints cached with Spring Cache (`@Cacheable`/`@CacheEvict` on admin mutations).
- Contact messages persisted in MySQL and listed in the admin inbox.
- Contact rate limiting (in-memory sliding window per client address).
- Actuator health at `/actuator/health`, OpenAPI docs at `/v3/api-docs`, Swagger UI at `/swagger-ui.html`.

---

## Repository layout

```
.
├─ backend/                     Spring Boot 4 application (Maven)
│  ├─ src/main/java/com/purav/portfolio/
│  │  ├─ config/                SecurityConfig, AdminBootstrap, OpenApiConfig
│  │  ├─ controller/            Public controllers + controller/admin/*
│  │  ├─ dto/ entity/ mapper/ repository/ service/ security/ validation/ exception/
│  │  └─ PortfolioApplication.java
│  ├─ src/main/resources/
│  │  ├─ application.properties / application-dev.properties / application-prod.properties
│  │  └─ db/migration/V1__init_schema.sql, V2__seed_portfolio_data.sql
│  ├─ src/test/java/...         Unit + integration tests (H2, MockMvc, Mockito)
│  ├─ Dockerfile  .dockerignore  pom.xml
├─ frontend/                    React + TypeScript + Vite SPA
│  ├─ src/
│  │  ├─ admin/                 Login, dashboard shell, panels, modal/form primitives
│  │  ├─ components/            terminal/, animations/, layout/, sections/, icons/
│  │  ├─ context/               AuthContext, ToastContext
│  │  ├─ hooks/                 useTerminal, usePortfolioData, useActiveSection
│  │  ├─ pages/                 HomePage, NotFoundPage
│  │  ├─ services/              api (Axios + CSRF), publicService, authService, adminService
│  │  ├─ utils/                 terminalCommands, offlineSnapshot, format, validation, motion, cn
│  │  ├─ test/                  setup.ts, test utils, fake API
│  │  └─ App.tsx  main.tsx  index.css
│  ├─ public/_redirects  vercel.json  nginx.conf
│  ├─ Dockerfile  .dockerignore  vite.config.ts  tsconfig.json  package.json  .env.example
├─ docker-compose.yml           MySQL 8.4 + backend + frontend (Nginx)
├─ .env.example                 Environment template for Compose / local runs
├─ .gitignore
├─ README.md
└─ PROGRESS.md                  Build log: what is done, verified results, next steps
```

---

## Quick start (Docker Compose)

Prerequisites: Docker Desktop / Docker Engine with Compose v2.

```powershell
Copy-Item .env.example .env
# Edit .env: set MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, ADMIN_USERNAME, ADMIN_PASSWORD (min 10 chars)
docker compose up -d --build
```

| URL | What |
| --- | --- |
| `http://localhost:3000` | Portfolio (terminal intro → portfolio) |
| `http://localhost:3000/admin` | Admin dashboard (via Nginx SPA fallback) |
| `http://localhost:8080/swagger-ui.html` | Swagger UI (when `API_DOCS_ENABLED=true`) |
| `http://localhost:8080/actuator/health` | Backend health |

The frontend container serves the built SPA through Nginx and proxies `/api/*` to the backend container, so the browser only talks to one origin. MySQL data is stored in the `purav-os-mysql-data` volume. The backend uses the `prod` profile; because the bundled stack is plain HTTP on localhost, Compose defaults `COOKIE_SAME_SITE=Lax` and `COOKIE_SECURE=false` — override them for HTTPS deployments.

> Ports can be changed in `.env` (`FRONTEND_PORT`, `BACKEND_PORT`, `MYSQL_PORT`).

---

## Local development

Prerequisites: **JDK 21**, **Maven 3.9+**, **Node.js 22+ / npm**, **MySQL 8+** (or Docker).

### 1. Database

```powershell
# Replace the two placeholder passwords with your own local values first.
docker run -d --name purav-os-mysql -p 3307:3306 `
  -e MYSQL_DATABASE=purav_os -e MYSQL_USER=purav -e MYSQL_PASSWORD="replace-with-local-db-password" `
  -e MYSQL_ROOT_PASSWORD="replace-with-local-root-password" mysql:8.4
```

Any MySQL 8 instance works; point `DB_URL` at it. Flyway creates the schema and seeds the content automatically on first start.

### 2. Backend

```powershell
cd backend
$env:SPRING_PROFILES_ACTIVE = "dev"
$env:DB_URL = "jdbc:mysql://localhost:3307/purav_os?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&useUnicode=true&characterEncoding=UTF-8"
$env:DB_USERNAME = "purav"
$env:DB_PASSWORD = "replace-with-local-db-password"
$env:ADMIN_USERNAME = "replace-with-admin-username"
$env:ADMIN_PASSWORD = "replace-with-strong-admin-password"   # min 10 chars; only used while admins table is empty
mvn spring-boot:run
```

Without `SPRING_PROFILES_ACTIVE`, the base `application.properties` defaults to `jdbc:mysql://localhost:3306/purav_os` with `DB_USERNAME=purav` and an empty password; override via env vars.

Run tests / build the jar:

```powershell
mvn test
mvn -DskipTests package     # → target/purav-os-backend-1.0.0.jar
java -jar target/purav-os-backend-1.0.0.jar
```

### 3. Frontend

```powershell
cd frontend
npm install
# Optional: copy .env.example to .env.local — default API base is http://localhost:8080/api
npm run dev                 # http://localhost:5173
```

Other scripts: `npm run build` (tsc + Vite production build), `npm run preview`, `npm run typecheck`, `npm run test`, `npm run test:watch`.

CORS on the backend allows `http://localhost:5173` by default (`CORS_ALLOWED_ORIGINS`).

---

## Environment variables

### Backend

| Variable | Default | Purpose |
| --- | --- | --- |
| `SERVER_PORT` | `8080` | HTTP port |
| `SPRING_PROFILES_ACTIVE` | _(none)_ / `dev` / `prod` | `prod` tightens cookies and requires DB + CORS vars |
| `DB_URL` | `jdbc:mysql://localhost:3306/purav_os?...` | JDBC URL (required in `prod`) |
| `DB_USERNAME` | `purav` | DB user (required in `prod`) |
| `DB_PASSWORD` | _(empty)_ | DB password (required in `prod`) |
| `ADMIN_USERNAME` | _(empty)_ | First-admin username (`[A-Za-z0-9._-]{3,60}`) |
| `ADMIN_PASSWORD` | _(empty)_ | First-admin password (min 10 chars; values starting with `change-me` are rejected) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated explicit `http(s)` origins; wildcards are rejected (required in `prod`) |
| `COOKIE_SAME_SITE` | `Lax` (`None` in `prod`) | `SameSite` for session + CSRF cookies |
| `COOKIE_SECURE` | `false` (`true` in `prod`) | `Secure` flag for session + CSRF cookies |
| `SESSION_TIMEOUT` | `30m` | Admin session idle timeout |
| `CONTACT_RATE_LIMIT_MAX` | `5` | Contact submissions allowed per window per client address |
| `CONTACT_RATE_LIMIT_WINDOW_SECONDS` | `600` | Rate-limit window length |
| `TRUSTED_PROXIES` | loopback + private ranges | Proxies whose `X-Forwarded-For` is trusted by the contact rate limiter (comma-separated IPs/CIDRs) |
| `API_DOCS_ENABLED` | `false` in `prod` | Set `true` to enable Swagger UI / OpenAPI (Compose local default is `true`) |
| `JAVA_OPTS` | `-XX:MaxRAMPercentage=75` | JVM flags used by the container entrypoint |

`prod` profile (`SPRING_PROFILES_ACTIVE=prod`) uses `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` and `CORS_ALLOWED_ORIGINS` with no defaults, so startup fails fast if they are missing. `API_DOCS_ENABLED` defaults to `false` in `prod`.

### Frontend

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Base URL of the API **including** `/api`. Use `/api` behind the Nginx/reverse-proxy setup. |

### Docker Compose

See [`.env.example`](.env.example) for the full list (`MYSQL_*`, `MYSQL_PORT`, `BACKEND_PORT`, `FRONTEND_PORT`, `ADMIN_*`, `CORS_ALLOWED_ORIGINS`, `TRUSTED_PROXIES`, `COOKIE_*`, `SESSION_TIMEOUT`, `CONTACT_RATE_LIMIT_*`, `API_DOCS_ENABLED`, `JAVA_OPTS`, `VITE_API_BASE_URL`). `.env` is git-ignored; only `.env.example` with placeholders is committed. Production hosting uses [`PRODUCTION_ENV.example`](PRODUCTION_ENV.example).

---

## Admin account & security model

- **Authentication:** Spring Security with an `AuthenticationManager` + `AdminUserDetailsService`; passwords stored as **BCrypt** hashes. Sessions are server-side, referenced by an **HttpOnly** cookie (`PURAVOS_SESSION`), `SameSite`/`Secure` configurable. Session fixation protection is enabled.
- **CSRF:** cookie-based double-submit (`CookieCsrfTokenRepository.withHttpOnlyFalse()`), `XSRF-TOKEN` cookie + `X-XSRF-TOKEN` header. The SPA fetches the raw token from `GET /api/csrf`, caches it, sends it on every mutating admin/auth request, and transparently refreshes + retries once on a CSRF-related `403`. `POST /api/contact` is CSRF-exempt (no authenticated session to protect; rate-limited instead). Login and logout also go through CSRF; the token is refreshed after login/logout.
- **Authorization:** `/api/admin/**` requires role `ADMIN`; public reads (`GET /api/profile`, `/api/skills`, `/api/projects`, `/api/projects/{slug}`, `/api/experience`, `/api/achievements`), `GET /api/csrf`, `POST /api/contact`, actuator health/info and (when `API_DOCS_ENABLED=true`) OpenAPI/Swagger are public. `prod` disables API docs by default.
- **CORS:** restricted to `CORS_ALLOWED_ORIGINS` with credentials enabled.
- **First-admin bootstrap:** `AdminBootstrap` creates the first administrator **only when the `admins` table is empty**. Credentials come solely from `ADMIN_USERNAME` / `ADMIN_PASSWORD`; if missing/invalid (username pattern, password `< 10` chars or an example `change-me...` placeholder) it logs a warning and skips. Existing administrators are never overwritten or reset from environment variables.
- **No production credentials in source**; test fixtures use test-only values against in-memory H2 (`application-test.properties`).
- **Contact rate limiting:** in-memory sliding window keyed by client address (`5` requests / `10` minutes by default) → `429` with a friendly message. The client address is resolved by `ClientIpResolver`: `X-Forwarded-For` is honoured only when the TCP peer is in `TRUSTED_PROXIES` (loopback/private by default), and the bundled Nginx overwrites forwarding headers with the real client IP, so callers cannot bypass the limit by spoofing headers. In-memory means it is per backend instance and resets on restart.
- **No login rate limiting** is implemented - the login page does not claim otherwise. Add throttling at the proxy/WAF for production; see [`DEPLOYMENT.md`](DEPLOYMENT.md).
- **Error hygiene:** API errors use a uniform JSON body; stack traces/binding internals are not exposed (`server.error.include-* = never`, including in `prod`).

> On first login after bootstrapping, you may want to remove `ADMIN_PASSWORD` from the environment; it is ignored once any admin exists.

---

## API reference

Base URL: `/api`. Errors use a consistent JSON body (message + optional `fieldErrors`). Mutating requests other than `/api/contact` require the `X-XSRF-TOKEN` header and session/CSRF cookies as applicable.

### Public

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/profile` | Public profile |
| `GET` | `/api/skills` | Active skills in display order |
| `GET` | `/api/projects` | Active projects; featured/SyllabusAce first, PREEMINENT always last |
| `GET` | `/api/projects/{slug}` | Single active project |
| `GET` | `/api/experience` | Leadership & training entries |
| `GET` | `/api/achievements` | Achievements |
| `GET` | `/api/csrf` | Returns `{ token, headerName }` and sets the `XSRF-TOKEN` cookie |
| `POST` | `/api/contact` | Submit a contact message (validated, rate limited → `201`) |
| `GET` | `/actuator/health` | Health probe |

### Admin — authentication

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/admin/auth/login` | `{ username, password }` → admin user; rotates session/CSRF |
| `POST` | `/api/admin/auth/logout` | Invalidates the session |
| `GET` | `/api/admin/auth/me` | Current admin, or `401` |

### Admin — data (role `ADMIN`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/admin/dashboard/stats` | Counts for the overview |
| `GET` / `PUT` | `/api/admin/profile` | Read / update the profile |
| `GET` | `/api/admin/projects?page=&size=` | Paginated projects |
| `GET` / `POST` | `/api/admin/projects`, `/api/admin/projects/{id}` | Read one project, create project |
| `PUT` / `DELETE` | `/api/admin/projects/{id}` | Update / delete project |
| `GET` / `POST` | `/api/admin/skills` | List / create skill |
| `PUT` / `DELETE` | `/api/admin/skills/{id}` | Update / delete skill |
| `GET` / `POST` | `/api/admin/experience` | List / create experience |
| `PUT` / `DELETE` | `/api/admin/experience/{id}` | Update / delete experience |
| `GET` / `POST` | `/api/admin/achievements` | List / create achievement |
| `PUT` / `DELETE` | `/api/admin/achievements/{id}` | Update / delete achievement |
| `GET` | `/api/admin/messages?filter=all\|unread\|read&page=&size=` | Paginated inbox |
| `GET` | `/api/admin/messages/{id}` | Read one message |
| `PATCH` | `/api/admin/messages/{id}/read` | Mark as read |
| `DELETE` | `/api/admin/messages/{id}` | Delete message |

Interactive docs: `/swagger-ui.html` (JSON at `/v3/api-docs`). The `prod` profile default is `API_DOCS_ENABLED=false`; enable it explicitly only if you want public API docs. The Compose local stack sets `API_DOCS_ENABLED=true` in `.env.example` for convenience.

---

## Content, seed data & placeholders

- Migrations: `V1__init_schema.sql` (tables: `profiles`, `skills`, `projects`, `project_technologies`, `experiences`, `achievements`, `contact_messages`, `admins`, plus Flyway history), `V2__seed_portfolio_data.sql` (original idempotent seed, kept byte-for-byte unchanged for Flyway checksum stability) and `V3__update_portfolio_content.sql` (applies the owner-supplied final content over the V2 placeholder rows), and `V4__correct_preeminent_database.sql` (guarded update of PREEMINENT's seeded `MySQL` chip to `PostgreSQL` after inspecting its public repository), and `V5__training_timeline_clarification.sql` (records that the Full Stack Development Training took place during semesters 2-1 and 2-2; calendar dates stay `NULL`).
- Seed data is the owner-supplied final portfolio content for the profile, all five projects (descriptions, problem statements, personal contributions, technology chips, GitHub/demo links), the four experience entries and the four achievements. No invented metrics, dates, links, project features or technologies.
- The seed **never overwrites admin-managed content**: V2 inserts only when rows are absent (`ON DUPLICATE KEY UPDATE id = id`), and each V3/V4/V5 `UPDATE` is guarded by the original seeded value, so any row already edited through the admin dashboard is left untouched. Admin updates remain the source of truth afterwards.
- `frontend/src/utils/offlineSnapshot.ts` mirrors the same seed content and is used only as the clearly labelled offline fallback (and for instant first paint).
- SyllabusAce is pre-set as featured with the verified facts (first hackathon-winning, first deployed, ~10–15 active users, personally used); PREEMINENT is pinned last.
- **Intentionally empty until supplied** (rendered as “not added” / initials / no date rather than invented): `profiles.photo_url` (profile photo URL), `projects.image_url` for all five projects (real screenshots), and dates for HHC Hackathon Club – Co-lead, Full Stack Development Training, 3rd Prize – Frost AI and Top 12 – HYP 7.0. The placeholder-marking UI (`Editable placeholder — …` amber dashed style and `link-not-added` chips) stays in place for any future draft entries.
- **Technology lists were checked against the public GitHub repositories** and adjusted only where the repository differs: SyllabusAce’s repository is `PURAV1415/SyallabusAce` (the previously supplied `…/SyllabusAce` URL returns 404), and its stack is listed as Next.js, TypeScript, Genkit, Gemini API, Firebase App Hosting (only used for hosting — there is no Firebase SDK dependency in that repo), Tailwind CSS. Semantic Plagiarism Detection Agent has no public repository, so its stack is shown as supplied and remains unverified. PREEMINENT’s current `prisma/schema.prisma` targets PostgreSQL (Supabase), so the portfolio lists PostgreSQL; the repository still keeps a local MySQL option (`prisma/schema.local.prisma` and `docker-compose.yml`).
- **Upgrading an existing database:** no reset is needed. A database created from the earlier build already has V1/V2 recorded; on the next backend start Flyway applies the pending migrations (`V3__update_portfolio_content.sql`, `V4__correct_preeminent_database.sql`, `V5__training_timeline_clarification.sql`) on top of it. (Editing V2 instead would have caused a Flyway checksum mismatch — that is why the content upgrade lives in V3.)

---

## Frontend behaviour: terminal, offline fallback, admin

- **Terminal** (`src/components/terminal/`, `src/utils/terminalCommands.ts`, `src/hooks/useTerminal.ts`): boot lines type out (instant under reduced motion / tests), welcome message, command execution with busy state, history, Tab completion, `clear`, and `enter` → glitch transition → portfolio. Shares the portfolio's dark navy + blue/cyan/violet palette (`index.css` terminal & glitch tokens, `terminal/lineStyles.ts`) instead of a separate green CRT theme, so the intro and the site feel like one product. The terminal calls the API directly (`publicApiDirect`) so failures surface honestly as “Service unavailable”.
- **Data sourcing** (`src/services/publicService.ts`): each public read returns `{ data, source: 'network' | 'cache' | 'offline', cachedAt? }`. On network failure it falls back to a `localStorage` cache (`purav-os:cache:v1:*`) and then the bundled snapshot. Malformed payloads and aborted requests are handled explicitly (aborts are re-thrown; malformed responses fall back). The home page uses `sourceOf(...)` to show the worst-case origin across sections.
- **CSRF-aware API client** (`src/services/api.ts`): `withCredentials`, automatic CSRF fetch/header injection for mutations except `/contact`, and one-time refresh + retry on CSRF `403`.
- **Routing** (`src/App.tsx`): `/`, `/admin` → `/admin/dashboard`, `/admin/login`, `/admin/dashboard` (protected), `*` → NotFound. Client-side routing on static hosts is supported by `frontend/vercel.json` and `frontend/public/_redirects` (and by the Nginx fallback in Docker).

---

## Testing

### Backend

```powershell
cd backend
mvn -B test
```

- Unit tests: `ContactServiceTest`, `ProjectServiceTest`, `HttpUrlValidatorTest`, `AdminBootstrapTest`, `ClientIpResolverTest`, `SecurityConfigCorsTest`.
- Persistence tests on H2 in MySQL mode using the **same Flyway migrations and seed**: `RepositoryTest`.
- Full-stack MockMvc tests on H2: `PublicApiIntegrationTest` (public endpoints, ordering, validation, rate limit) and `AdminSecurityIntegrationTest` (auth/CSRF/session, 401/403 behaviour, CRUD + validation for every admin resource, contact → inbox flow, logout). `PortfolioApplicationTests` covers context + actuator/OpenAPI wiring.
- **Last verified result:** `Tests run: 89, Failures: 0, Errors: 0, Skipped: 0` - `BUILD SUCCESS`.

### Frontend

```powershell
cd frontend
npm run test          # vitest run
npm run typecheck
npm run build
```

Vitest + React Testing Library with `src/test/setup.ts` (jest-dom matchers, reduced-motion `matchMedia`, `IntersectionObserver` / `ResizeObserver` / clipboard / scroll mocks). Test files cover:

- `utils/terminalCommands.test.ts` — command catalogue, parsing, completions, every command, API-failure honesty, memoization.
- `components/terminal/Terminal.test.tsx` — boot/welcome, Skip/Enter fallbacks, `help`, case-insensitivity, unknown command, backend-down message + retry, history, Tab autocomplete, `clear`, `date`, `enter`.
- `components/animations/GlitchTransition.test.tsx` — accessible overlay, reduced/full durations, cleanup.
- `pages/HomePage.test.tsx` — terminal → glitch → portfolio, `enter`, Skip Intro, reopening the terminal, offline/cache banner labelling + retry.
- `components/sections/ProjectsSection.test.tsx` — ordering, featured first / PREEMINENT last, SyllabusAce known-fact chips only, seeded content + technology chips + real/missing link honesty, placeholder marking, details expand/collapse, loading/empty states.
- `components/sections/ContactSection.test.tsx` — client validation, submit + reset, server error/rate-limit surfacing, field-error mapping, offline warning + copy email.
- `services/publicService.test.ts` — network → cache → offline sourcing, aborts, malformed payloads, contact POST.
- `services/api.test.ts` — error helpers, CSRF fetch/caching, mutation header injection, contact exemption, refresh-and-retry on CSRF 403, no retry for authorization 403.
- `admin/AdminLoginPage.test.tsx` — redirect when anonymous, validation, rejected login copy (no rate-limit claim), password toggle, success redirect, unreachable service.
- `admin/AdminDashboard.test.tsx` — stats/navigation, project create/edit/validation errors/delete/cancel, skills create/delete, experience/achievements listing, message open/mark-read/detail/delete/filter, profile dirty tracking/save, sign out, 401 expiry.
- `utils/format.test.ts` — formatting helpers + contact validation rules.

**Last verified result:** `Test Files 11 passed (11)`, `Tests 95 passed (95)`; `tsc --noEmit` clean; `vite build` succeeded (see [`PROGRESS.md`](PROGRESS.md) for details).

### Integration smoke test

The backend jar was smoke-tested against a real **MySQL 8.4** container and via `curl.exe`: Flyway V1–V5 applied, all five projects seeded in the exact required order with the owner-supplied content, CSRF/login/logout flow, `403` without CSRF on admin mutations, project create/read/delete, contact `201`, message list/mark/delete, and BCrypt admin bootstrap. The Compose stack (MySQL + backend + Nginx-served frontend on `http://localhost:3000`) was rebuilt after the production-audit fixes with health checks, and the updated content was verified through the Nginx `/api` proxy. Details are recorded in [`PROGRESS.md`](PROGRESS.md) and [`PRODUCTION_AUDIT.md`](PRODUCTION_AUDIT.md).

---

## Deployment

### Option A — single host with Docker Compose (simplest)

1. Provision a VM with Docker + Compose and a domain.
2. `git clone` the repo, create `.env` from `.env.example` with strong secrets.
3. Set `CORS_ALLOWED_ORIGINS=https://your-domain`, `FRONTEND_PORT=3000` (or bind Nginx directly on 80/443), and `COOKIE_SECURE=true` (plus `COOKIE_SAME_SITE=None` only if Nginx and the browser are cross-site).
4. Put a TLS-terminating reverse proxy (Caddy, Traefik, Nginx, or the cloud LB) in front of the frontend container; terminate HTTPS there and forward `/` to `frontend:80`. If an external proxy sits between the browser and the bundled Nginx, configure Nginx's real-IP handling (or pass the client address in a way the bundled Nginx overwrites with `$remote_addr`) so the contact rate limiter sees real client addresses.
5. Set `COOKIE_SAME_SITE=None` only for cross-site setups; otherwise keep `Lax`.
6. `docker compose up -d --build`; wait for all three services to report healthy (`docker compose ps`).

### Option B — split hosting (Vercel frontend + Java backend host + managed MySQL)

Full step-by-step instructions, environment matrices, verification commands, rotation and rollback are in [`DEPLOYMENT.md`](DEPLOYMENT.md); copy [`PRODUCTION_ENV.example`](PRODUCTION_ENV.example) as a starting template.

**Database:** provision managed MySQL 8 (for example a managed cloud MySQL service). Do not assume any free tier is available. Note host, port, database, user, password and the TLS parameters required by the provider (for example append `&useSSL=true` or `&sslMode=REQUIRED` to `DB_URL`).

**Backend (Java host: Render Web Service / Railway / Fly.io / VM with HTTPS):**

- Build: `mvn -B -DskipTests package` (Java 21) or deploy `backend/Dockerfile`.
- Start: `java -jar target/purav-os-backend-1.0.0.jar` (or the container).
- Env: `SPRING_PROFILES_ACTIVE=prod`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGINS=https://<your-vercel-domain>`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` (first boot only), `COOKIE_SAME_SITE=None` (default in prod), `COOKIE_SECURE=true` (default in prod), `TRUSTED_PROXIES=<platform proxy ranges>`, `API_DOCS_ENABLED=false`. `API_DOCS_ENABLED` defaults to `false` in `prod`.
- Health check path: `/actuator/health`.
- Ensure HTTPS is used end-to-end. The backend does not trust arbitrary `X-Forwarded-*` headers (`server.forward-headers-strategy=none`); the contact rate limiter only honours `X-Forwarded-For` from `TRUSTED_PROXIES`. Set `TRUSTED_PROXIES` to the proxy ranges of your host (or leave it empty if clients connect directly), and make sure the proxy overwrites incoming forwarding headers.

**Frontend (Vercel or Netlify):**

- Root directory: `frontend`; build command `npm run build`; output `dist` (Vercel config is included in `frontend/vercel.json`; Netlify picks up `frontend/public/_redirects`).
- Env: `VITE_API_BASE_URL=https://<backend-host>/api`.
- Cross-site cookies require `SameSite=None; Secure`, which is the `prod` default — the frontend and backend must both be served over HTTPS. `CORS_ALLOWED_ORIGINS` must list the exact frontend origin.

### Deployment checklist

- [ ] Strong unique `MYSQL_*`/`DB_*` and `ADMIN_PASSWORD` set via environment/secret manager (never committed).
- [ ] `CORS_ALLOWED_ORIGINS` lists only your real frontend origin(s); explicit `http(s)` origins only.
- [ ] `SPRING_PROFILES_ACTIVE=prod` so cookies are `Secure` and DB/CORS env vars are mandatory.
- [ ] HTTPS enabled on both frontend and backend.
- [ ] `API_DOCS_ENABLED=false` (the `prod` default) unless you explicitly want public Swagger UI.
- [ ] `TRUSTED_PROXIES` matches the backend host's proxy ranges.
- [ ] After the first admin is bootstrapped, remove `ADMIN_PASSWORD` from runtime env if your platform supports it.
- [ ] Remaining gaps added from `/admin` when available: profile photo URL, project screenshots, and the four unconfirmed dates (HHC Co-lead, Full Stack Development Training, Frost AI, HYP 7.0).

---

## Known limitations & notes

- **Login rate limiting is not implemented.** Only the contact form is rate-limited, and that limiter is in-memory per backend instance. For multi-instance deployments consider a shared store (e.g. Redis/Bucket4j) and add login throttling at the proxy or application layer.
- **No public self-registration / password reset UI.** The admin account is created by bootstrap; changing a password is currently done by updating the database hash (or resetting the admins table and re-bootstrapping).
- **No email delivery.** Contact messages are stored and shown in the admin inbox; replying is done via the `mailto:` link.
- **Cache is in-process** (Spring Cache / Caffeine). If you run multiple backend replicas, admin mutations evict only the local cache; TTLs/short-lived caches or a shared cache would be needed for strict cross-replica consistency.
- **Offline snapshot** in the frontend mirrors the initial seed; live edits made in admin are reflected on the next successful fetch and cached in `localStorage`, but the bundled snapshot itself only changes when the frontend is rebuilt.
- **Seed data has intentional gaps** where information was not supplied (profile photo URL, project screenshots, four dates). These are left empty — shown as initials / no date / “not added” — rather than invented; any text starting with `Editable placeholder — …` is styled as a visible draft placeholder in the UI and terminal.
- `.github/modernize/` is local harness metadata and is git-ignored.
