# PURAV.OS - Production Deployment Guide

> Status: production-ready **template and procedure**, not a claim that the app is currently deployed.
> Local Docker Compose, tests, migrations and API flows were verified on 2026-12-19 (see [`PRODUCTION_AUDIT.md`](PRODUCTION_AUDIT.md) and [`PROGRESS.md`](PROGRESS.md)). The steps below require your own accounts and credentials.

## Target architecture

```
Visitor browser
   │  HTTPS
   ▼
Vercel (static Vite SPA from frontend/)          Java backend host (Docker or jar, HTTPS)
   │  cross-origin API calls                         │  JDBC TLS
   └──────────────► https://<backend-host>/api ─────► Managed MySQL 8
```

- **Frontend:** Vercel project rooted at `frontend/` (Vite build, `vercel.json` rewrites + security headers). Netlify works too via `frontend/public/_redirects`.
- **Backend:** Java 21 running `backend/target/purav-os-backend-1.0.0.jar` or `backend/Dockerfile`, profile `prod`, health check `/actuator/health`.
- **Database:** managed MySQL 8 (for example a managed cloud MySQL service). Do not assume any free tier is available; confirm pricing, backups, TLS and region before choosing.
- **Admin session model:** server-side in-memory sessions and in-memory rate limiting. Run **one backend instance** (recommended), or enable platform sticky sessions; otherwise admin logins and rate limits are per instance.

Copy [`PRODUCTION_ENV.example`](PRODUCTION_ENV.example) as your environment checklist. It contains placeholders only.

---

## Step 1 - Confirm prerequisites and accounts

- [ ] GitHub repository access (the repo is `PURAV1415/PURAVOS`; deployment should use a reviewed commit).
- [ ] Vercel account (or Netlify) for the frontend.
- [ ] Java backend host account (Render/Railway/Fly.io/VM, etc.) with **Java 21** or Docker support and HTTPS.
- [ ] Managed MySQL 8 instance with a dedicated database and user.
- [ ] A domain/subdomain plan for the frontend (and optionally the backend).
- [ ] Secret manager / environment-variable UI on both hosts.
- [ ] Local verification passes before shipping (Step 2).

## Step 2 - Verify the release candidate locally

Run from the repository root before pushing/tagging a release:

```powershell
cd backend
mvn -B -ntp test          # last verified: 89 tests, 0 failures, 0 errors
mvn -B -DskipTests package

cd ..\frontend
npm ci
npx vitest run --maxWorkers=3   # last verified: 11 files, 95 tests passed
npx tsc --noEmit
npm run build

cd ..
docker compose up -d --build
docker compose ps         # mysql, backend and frontend all healthy
```

- Confirm `.env` is not tracked (`git ls-files .env` must print nothing) and no real credential appears in the diff.
- Optional local stack check: `http://localhost:3000`, `http://localhost:3000/api/projects`, `http://localhost:8080/actuator/health`.
- Keep local `.env` out of any deployment upload; production values are entered only in the hosting dashboards/secret stores.

## Step 3 - Provision managed MySQL 8

1. Create a MySQL 8 instance in a region close to the backend host.
2. Create a dedicated database (for example `purav_os`) and a dedicated application user with privileges only on that database (`SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, DROP` as required by Flyway migrations).
3. Require TLS connections and note the exact connection parameters from your provider.
4. Configure automated backups and point-in-time recovery if available; take a manual snapshot before the first deploy.
5. Build `DB_URL` for the backend, for example:

```text
jdbc:mysql://<managed-mysql-host>:3306/<database>?useSSL=true&requireSSL=true&serverTimezone=UTC&useUnicode=true&characterEncoding=UTF-8
```

Use the provider's required TLS parameters instead if they differ. Do **not** commit this URL with credentials.

## Step 4 - Deploy the backend (Java 21 + `prod` profile)

**Option A - container (Dockerfile):** deploy `backend/Dockerfile` from the repository root context `backend/`; the image runs as non-root user `puravos`, exposes `8080`, and supports `JAVA_OPTS`.

**Option B - jar:** build `mvn -B -DskipTests package`, copy `backend/target/purav-os-backend-1.0.0.jar`, and run:

```bash
java -jar purav-os-backend-1.0.0.jar
```

Set environment variables from [`PRODUCTION_ENV.example`](PRODUCTION_ENV.example):

| Variable | Production value |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `SERVER_PORT` | Port supplied by the host (often `8080`; use the platform's expected port) |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Managed MySQL connection details (required; no defaults in `prod`) |
| `CORS_ALLOWED_ORIGINS` | Exact frontend origin, e.g. `https://<your-frontend-domain>` (required; wildcards/paths/placeholders rejected at startup) |
| `COOKIE_SAME_SITE`, `COOKIE_SECURE` | `None` + `true` for Vercel + separate backend origin; `Lax` + `true` only for a same-site setup |
| `SESSION_TIMEOUT` | e.g. `30m` |
| `CONTACT_RATE_LIMIT_MAX`, `CONTACT_RATE_LIMIT_WINDOW_SECONDS` | `5`, `600` by default |
| `TRUSTED_PROXIES` | Comma-separated IP/CIDR ranges of the backend host's proxy, or empty only when clients connect directly |
| `API_DOCS_ENABLED` | `false` (default in `prod`) |
| `JAVA_OPTS` | e.g. `-XX:MaxRAMPercentage=75` |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Set for the **first boot only** (Step 6), then remove |

Health check path: **`GET /actuator/health`** (returns `{"status":"UP", ...}`). Configure the platform to use it.

Notes:
- The backend does not trust arbitrary forwarding headers (`server.forward-headers-strategy=none`). Contact rate limiting trusts `X-Forwarded-For` only from `TRUSTED_PROXIES`. Make sure the host's edge proxy overwrites forwarding headers and that `TRUSTED_PROXIES` contains the proxy range (for example a `/8` private range the platform uses). Leaving the default private ranges is acceptable only if the proxy peer is in those ranges and the backend is not directly reachable from the internet with a private source address.
- If you add multiple backend instances later, move sessions, cache and rate limiting to a shared store and enable sticky sessions in the meantime.
- Do not publish Swagger/OpenAPI unless intended: `API_DOCS_ENABLED=false` keeps `/swagger-ui.html` and `/v3/api-docs` unavailable.

## Step 5 - Run database migrations (Flyway)

Flyway runs automatically on backend startup against `DB_URL`:

- `V1` - schema (`profiles`, `skills`, `projects`, `project_technologies`, `experiences`, `achievements`, `contact_messages`, `admins`, Flyway history)
- `V2` - initial seed
- `V3` - owner-supplied content update
- `V4` - PREEMINENT seeded chip corrected from `MySQL` to `PostgreSQL`
- `V5` - Full Stack Development Training description notes semesters 2-1 and 2-2

Checks:
- [ ] Snapshot/backup the database before the first backend boot.
- [ ] Deploy/start the backend and read the logs: Flyway should apply pending migrations and the app should start with no errors.
- [ ] Verify `flyway_schema_history` shows versions 1-5 with `success = 1`.
- [ ] **Never edit an applied migration file.** Any future content or schema change must be a new `V6__*.sql` migration. Existing admin-managed edits are guarded: migrations only update rows that still contain the original seeded values.
- [ ] Do not delete or reset the database/volume to fix an error; restore from backup or fix forward with a new migration.

## Step 6 - Bootstrap the first administrator safely

The first admin is created only while `admins` is empty. `ADMIN_PASSWORD` must be at least 10 characters and must not start with `change-me`.

1. Before the first backend start (or while `admins` is empty), set `ADMIN_USERNAME` and a unique, strong 10+ character `ADMIN_PASSWORD` in the backend host's secret manager.
2. Start/redeploy the backend and log in at `https://<frontend-domain>/admin/login`.
3. Confirm the dashboard loads, then **remove `ADMIN_USERNAME` and `ADMIN_PASSWORD` from the backend runtime environment** and redeploy. Existing administrators are never changed or reset by environment variables.
4. Never paste credentials into issues, docs, chat or screenshots.

### If the admin password is compromised (rotation)

The old development credential that was previously exposed in repository docs must be treated as compromised. It no longer works against the local administrator (verified `401`), it was removed from the current tree, and it should never be reused. Git history still contains the earlier commit; do not rewrite shared history unless the team explicitly decides to.

Exact rotation procedure (works for local Compose or managed MySQL):

```sql
-- 1. Back up the admins table, then delete the affected admin account(s).
--    Deleting every admin row returns the app to the "no admin" state.
DELETE FROM admins WHERE username = 'purav_admin';
```

```powershell
# 2a. Local Compose: put the NEW strong ADMIN_USERNAME/ADMIN_PASSWORD in .env, then:
docker compose up -d --force-recreate backend
docker compose logs backend   # expect: Bootstrapped initial administrator account '<username>'

# 2b. Hosted backend: set the NEW ADMIN_USERNAME/ADMIN_PASSWORD in the secret manager,
#     restart/redeploy the backend, verify the bootstrap log line, remove the two env vars,
#     redeploy again.
```

- The restart clears all in-memory sessions, so existing admin sessions are invalidated.
- If you keep multiple admins and only rotate one password, update that row's BCrypt hash (`$2a$`/`$2b$`/`$2y$`, cost 10+) generated by a trusted BCrypt tool; do not insert plaintext. Deleting and re-bootstrapping is the simpler exact path for a single-admin site.
- After rotation, confirm the old password returns `401` and the new one logs in with `200`, then remove `ADMIN_*` from the environment.

## Step 7 - Deploy the frontend to Vercel

1. Import the repository into Vercel; set **Root Directory** to `frontend`.
2. Build command `npm run build`; output directory `dist` (Vite default). `frontend/vercel.json` supplies SPA rewrites and security headers/CSP. Commit `package-lock.json` and use `npm ci` where the platform supports it.
3. Set the build environment variable:

```text
VITE_API_BASE_URL=https://<your-backend-domain>/api
```

`VITE_API_BASE_URL` is baked into the static bundle; changing it requires a new frontend build/redeploy. Never include a trailing slash after `/api`.

4. Deploy and note the production URL (for example `https://<project>.vercel.app` or your custom domain).
5. Return to the backend host and set `CORS_ALLOWED_ORIGINS` to that exact origin (scheme + host, no trailing slash), then redeploy the backend if needed.
6. Add your custom domain in Vercel and let it issue the TLS certificate.

## Step 8 - Configure HTTPS, cookies and cross-site access

- Frontend and backend must both be HTTPS.
- For `https://<frontend>` calling `https://<backend>/api` on different sites, use `COOKIE_SAME_SITE=None` and `COOKIE_SECURE=true` (the `prod` defaults). The admin session cookie `PURAVOS_SESSION` is `HttpOnly; Secure; SameSite=None`; the `XSRF-TOKEN` cookie is readable by the SPA by design and is sent as `X-XSRF-TOKEN` on mutations.
- If you instead place both behind one domain/reverse proxy, use `COOKIE_SAME_SITE=Lax`, keep `COOKIE_SECURE=true`, and set `CORS_ALLOWED_ORIGINS` to that public origin.
- Verify `/api/contact` rate limiting is keyed per real client: `TRUSTED_PROXIES` must include the proxy peer ranges, and the proxy must overwrite `X-Forwarded-For`. The bundled Nginx config does this with `proxy_set_header X-Forwarded-For $remote_addr`.
- `CORS_ALLOWED_ORIGINS` accepts only explicit `http://` or `https://` origins without paths or wildcards; startup fails otherwise.

## Step 9 - Post-deploy verification

Replace placeholders with real URLs. Do not print secrets in command output.

```powershell
$front = "https://<your-frontend-domain>"
$back  = "https://<your-backend-domain>"

# Frontend, SPA fallback and security headers
curl.exe -s -o NUL -w "%{http_code}`n" "$front/"
curl.exe -s -D - -o NUL "$front/" | Select-String -Pattern "content-security-policy|x-frame-options|x-content-type-options|referrer-policy|permissions-policy"
curl.exe -s -o NUL -w "%{http_code}`n" "$front/admin/login"

# Backend health and public content
curl.exe -s "$back/actuator/health"
curl.exe -s "$back/api/projects"     # public read directly from the backend
curl.exe -s -H "Origin: $front" -D - -o NUL "$back/api/projects" | Select-String -Pattern "access-control-allow-origin"
curl.exe -s -o NUL -w "%{http_code}`n" "$back/swagger-ui.html"   # expect non-200 while docs are disabled
```

- [ ] `/` renders the terminal intro and Skip Intro / Enter Portfolio opens the portfolio; project order is SyllabusAce (featured), Semantic Plagiarism Detection Agent, ArguMentor AI, Event Management System, PREEMINENT; PREEMINENT shows `PostgreSQL`.
- [ ] `GET /api/projects` returns 5 projects; no `imageUrl` is present yet; links match the verified list (SyllabusAce repo `SyallabusAce`, ArguMentor, Event Management System, PREEMINENT; live demos where verified).
- [ ] Profile shows HITAM, HYP `Top 12` / `HYP 7.0` (not 8.0), SIH 2024/2025 as internal selection process, Frost AI 3rd Prize at GDG HITAM, training during semesters 2-1 and 2-2.
- [ ] Unknown path (e.g. `/no-such-page`) returns the SPA 404 page, not a server error.
- [ ] `GET /api/admin/auth/me` returns `401` when anonymous; `/admin` redirects to `/admin/login`.
- [ ] Login with the rotated admin account reaches `/admin/dashboard`; `/api/admin/auth/login` without `X-XSRF-TOKEN` returns `403`.
- [ ] Admin session cookie has `HttpOnly`, `Secure` and correct `SameSite`; no session cookie is exposed to JS.
- [ ] `/swagger-ui.html` and `/v3/api-docs` are unavailable while `API_DOCS_ENABLED=false`.
- [ ] Submit a contact message and confirm it appears in the admin inbox; send 6 rapid submissions from one client and confirm the 6th returns `429` (behind the host proxy, spoofing `X-Forwarded-For` must not reset the limit).
- [ ] `OPTIONS` preflight from the frontend origin succeeds and a different origin is not allowed.
- [ ] No stack traces or SQL details appear in error responses; server logs do not contain passwords or tokens.
- [ ] Check the browser console: only the expected anonymous `401` from `/api/admin/auth/me` (if present) should appear; no CSP violations.
- [ ] Clean up any test contact message/project created during verification.

## Step 10 - Operations, monitoring and rollback

- **Backups:** enable managed MySQL automated backups and test a restore; take a snapshot before each schema-release deploy.
- **Monitoring:** use the backend `/actuator/health` probe and platform log drains/alerts. Avoid logging request bodies or credentials. Health details are hidden by config.
- **Deploys:** keep `VITE_API_BASE_URL`, `CORS_ALLOWED_ORIGINS` and domains in sync. Deploy backend first when API/schema changes, then frontend.
- **Rollback:** Vercel and most backend hosts support instant rollback to a previous deployment. Never roll back a database by deleting data; if a migration must be undone, write and test a new forward migration or restore a pre-deploy backup with the team's approval.
- **Rate limiting / abuse:** the contact limiter is in-memory per instance. Login throttling is **not** implemented in the app (the login page does not claim it exists); add login throttling at the frontend/backend edge (WAF or reverse proxy) for production.
- **Email / password reset:** none built in. Contact replies use `mailto:` from the admin inbox. There is no self-service password-reset UI; use the rotation procedure in Step 6.
- **Content gaps still open until owner supplies them:** real screenshots for the 5 projects (`projects.image_url`), profile photo URL (`profiles.photo_url`), exact dates for HHC Co-lead, Full Stack Development Training, Frost AI 3rd Prize and HYP 7.0. Add them via the admin dashboard or a new Flyway migration; do not invent dates/URLs.
- **Unverified content:** Semantic Plagiarism Detection Agent has no public repository, so its technology list remains as supplied; PREEMINENT's local MySQL option is documented in its own repo but the portfolio chip now reflects its current Prisma PostgreSQL schema.
- **Local reference stack:** `docker compose up -d --build` with `.env` runs MySQL `8.4` on `${MYSQL_PORT}` (3307 in this workspace), backend on `8080` with the `prod` profile, and Nginx frontend on `3000`; all three services have health checks and the frontend waits for backend healthy. `docker compose down` stops it without deleting the `purav-os-mysql-data` volume; never use `down -v` on data you need.
