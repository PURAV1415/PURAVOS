# PURAV.OS - Pre-Deployment Audit

**Audit date:** 2026-12-19
**Repository:** `https://github.com/PURAV1415/PURAVOS` · branch `main` · audited base commit `79edb97`
**Scope:** frontend, backend, database/entities/migrations/seed, auth/security, Docker/Compose, environment variables, public APIs, tests, and documentation (`README.md`, `PROGRESS.md`).
**Method:** code/config/SQL inspection, baseline and post-fix test runs, live MySQL 8.4 + Compose + Nginx + browser verification. Findings were checked against the implementation, not trusted from prior docs.

> Production deployment was **not** performed. This audit prepares the repository and documents the remaining owner-side steps. No real cloud credentials are present in the repo.

---

## 1. Audit summary

| Area | Result |
| --- | --- |
| Backend tests | **89 passed**, 0 failures, 0 errors (`mvn -B -ntp test`) |
| Frontend tests | **95 passed** in 11 files (`npx vitest run --maxWorkers=3`) |
| TypeScript / production build | `tsc --noEmit` exit 0; `vite build` succeeds |
| Docker Compose | Rebuilt with `docker compose up -d --build`; `mysql`, `backend`, `frontend` all **healthy**; existing volume preserved |
| Database | Flyway **V1-V5** all `success=1` on MySQL 8.4; 5 projects, 31 technology rows, content verified |
| Auth / CSRF / cookies | Verified via live Nginx proxy: anonymous `401`, missing CSRF `403`, login `200`, `/me` `200`, logout `200` → `/me` `401`; old exposed dev password `401` |
| Contact rate limiting | Verified: 5×`201` then `429` even with spoofed `X-Forwarded-For` / `X-Real-IP` through Nginx |
| Browser | SPA renders under new CSP; project order and content correct; only expected anonymous `/me` `401` in console |
| Dependency audit | `npm audit` (including dev) → **0 vulnerabilities**; Maven runtime dependency tree reviewed; external CVE scanner not run |

Detailed verification evidence is in [`PROGRESS.md`](PROGRESS.md); deployment steps are in [`DEPLOYMENT.md`](DEPLOYMENT.md).

---

## 2. Findings and disposition

### Critical

**C1 - Exposed development credentials in tracked content (FIXED in current tree; history remains)**
- **Evidence:** a development admin password and local DB example credentials were committed in `README.md`, `PROGRESS.md`, and used as a test fixture in `frontend/src/admin/AdminLoginPage.test.tsx` in initial commit `79edb97`. The README also gave copy-paste local dev credentials.
- **Impact:** anyone with repository access could try the old admin password against a running instance; known credentials in docs are a security risk even for local/dev setups.
- **Fix:** removed the real values from `README.md`, `PROGRESS.md` and the test fixture; docs now use obvious placeholders, the test uses a generic unit-test value, and `.env.example` contains placeholders only. Backend tests never contained the value. `.env` remains gitignored and untracked.
- **Verification:** with the running Compose admin bootstrapped under a new local password, login with the old exposed dev password returns **`401`**; the current `.env` password returns **`200`**. Database `admins` has one row (`purav_admin`) with a BCrypt `$2a$` hash. The local `.env` password was not the old value and the DB passwords are not the old leaked examples.
- **Residual risk:** the value still exists in the public Git history (initial commit). History was **not** rewritten or force-pushed; treat the old credential as compromised and never reuse it. Exact rotation/incident steps are in [`DEPLOYMENT.md`](DEPLOYMENT.md) Step 6 (delete the admin row and re-bootstrap with a new password, or update a BCrypt hash; rotate anywhere else it was reused).

### High

**H1 - Contact rate limiter could be bypassed through proxy/forwarding headers (FIXED)**
- **Evidence:** `ContactController` used `httpRequest.getRemoteAddr()` while the base config enabled `server.forward-headers-strategy=framework` and Nginx appended `X-Forwarded-For`. Baseline runtime test through Nginx with distinct `X-Forwarded-For` values produced 6×`201` (no `429`), confirming the limiter did not see a stable client identity.
- **Fix:** added `ClientIpResolver` (`backend/src/main/java/com/purav/portfolio/security/`), which honours `X-Forwarded-For` only when the TCP peer is in `TRUSTED_PROXIES` (default loopback/private/ULA ranges; strict IPv4/IPv6 literal parsing with no DNS lookups), walks the chain from the right skipping trusted proxies, and never keys on untrusted spoofed headers. Set `server.forward-headers-strategy=none` and made bundled Nginx overwrite `X-Forwarded-For` and `X-Real-IP` with `$remote_addr` for `/api/`.
- **Verification:** 6 requests via Nginx with different spoofed `X-Forwarded-For`/`X-Real-IP` per request → `201, 201, 201, 201, 201, 429`. Added `ClientIpResolverTest` (10 tests) covering spoofing, proxy chains, ports, invalid headers/hostnames/out-of-range IPs, empty trusted list and invalid config. Test contact rows were deleted afterwards (existing messages untouched).
- **Note:** the limiter is in-memory per backend instance; see residual risks.

**H2 - Admin bootstrap accepted a known placeholder password (FIXED)**
- **Evidence:** `.env.example` shipped `ADMIN_PASSWORD=change-me-admin-password` (24 characters) while `AdminBootstrap` checked only length ≥ 10; copying `.env.example` unedited could create an admin with a publicly known password.
- **Fix:** `AdminBootstrap` now rejects passwords starting with `change-me` (case-insensitive) in addition to the length check; `.env.example` comments explain the rejection; `PRODUCTION_ENV.example` leaves admin variables blank; added `AdminBootstrapTest.examplePlaceholderPasswordSkipsBootstrap`.
- **Verification:** `AdminBootstrapTest` 6/6 pass; existing local admin was created with a separate strong password.

**H3 - API documentation enabled by default in `prod` (FIXED)**
- **Evidence:** `application-prod.properties` defaulted `springdoc.*.enabled` to `${API_DOCS_ENABLED:true}`. Compose local `.env` also uses `true`.
- **Fix:** `prod` default changed to `${API_DOCS_ENABLED:false}`; local Compose default stays `true` for convenience and is documented. README and `.env.example` updated.
- **Verification:** a temporary `prod`-profile container with `API_DOCS_ENABLED` unset returned `404` for `/v3/api-docs` and `/swagger-ui/index.html`, while `/actuator/health` returned `200`. Local Compose (with `API_DOCS_ENABLED=true`) returns `200` on `:8080` as expected.

**H4 - Backend had no Compose health check; frontend did not wait for backend readiness (FIXED)**
- **Fix:** added a backend healthcheck (`curl -fsS http://127.0.0.1:8080/actuator/health`) with start period/retries, and changed frontend `depends_on` to `condition: service_healthy` for backend.
- **Verification:** `docker compose up -d --build` transitioned backend to healthy before starting frontend; `docker compose ps` showed all three healthy. (MySQL already had a healthcheck and backend already waited for it.)

**H5 - CORS origin validation was too permissive (FIXED)**
- **Evidence:** origins were split on commas and only non-empty checked; values like `*` (as a literal), paths, query strings or malformed placeholder `https://<your-domain>` would be accepted by `setAllowedOrigins`.
- **Fix:** `SecurityConfig.parseAllowedOrigins` trims entries, strips a single trailing slash, deduplicates and requires explicit `http://`/`https://` origins with a host and no wildcard, userinfo, path, query or fragment; invalid config fails startup. Added `SecurityConfigCorsTest` (3 tests).
- **Verification:** tests pass; prod probe with `CORS_ALLOWED_ORIGINS=https://portfolio.example.com` returned `Access-Control-Allow-Origin` for that origin and none for `https://evil.example.com`.

### Medium

**M1 - OpenAPI/Swagger docs named the wrong session cookie (FIXED)**
- `OpenApiConfig` and `AdminAuthController` hardcoded `JSESSIONID`; the application uses `PURAVOS_SESSION` (`server.servlet.session.cookie.name`). Updated both descriptions/scheme name.

**M2 - Contact section made unsupported reply-time promises (FIXED)**
- `ContactSection.tsx` claimed "Responses usually arrive within a day or two" and "Typical reply time: 1-2 days" with no source of truth. Replaced with "Your details are only used to reply to your message." and "I'll reply as soon as I can." Tests still pass; rendered browser text verified.

**M3 - PREEMINENT stack description was outdated (FIXED via V4)**
- **Inspection (public repo only, not modified):** `PURAV1415/PREEMINENT` current `prisma/schema.prisma` declares `provider = "postgresql"` with latest commit "Switch Prisma provider to postgresql for Supabase"; `prisma/schema.local.prisma` and `docker-compose.yml` keep a local MySQL option. The portfolio listed `MySQL`.
- **Fix:** added guarded Flyway migration `V4__correct_preeminent_database.sql` changing only PREEMINENT's seeded technology row from `MySQL` to `PostgreSQL`; updated `offlineSnapshot.ts`, README notes and backend test assertions. No changes were made to the PREEMINENT repository.

**M4 - Full Stack Development Training timeline missing required semester information (FIXED via V5)**
- **Evidence:** the V3-seeded training description did not mention that training took place during semesters 2-1 and 2-2; exact calendar dates remain unavailable.
- **Fix:** added guarded `V5__training_timeline_clarification.sql` to prepend "during semesters 2-1 and 2-2" to the seeded description, updated `offlineSnapshot.ts` and backend assertions. Calendar dates remain `NULL` (not invented).

**M5 - Access-denied and data-integrity errors fell through to generic handling (FIXED)**
- Added `AccessDeniedException` → `403` and `DataIntegrityViolationException` → `409` handlers in `GlobalExceptionHandler` with safe messages and request logging (method + URI only, no bodies/credentials). Note: security filter-chain denials already used `RestAccessDeniedHandler`; this covers controller/service-layer cases.

**M6 - Missing security headers and CSP on static frontend (FIXED)**
- Added `Content-Security-Policy`, `Permissions-Policy` (plus `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) to Nginx and Vercel headers, repeating them in the `/assets/` and `/` location blocks (Nginx `add_header` inheritance). CSP: `default-src 'self'`; scripts self; styles self + inline (Framer Motion/inline styles); images self/data/https; fonts self; connect self (Nginx) / self + https (Vercel, cross-origin backend); frames/form/base locked down.
- **Verification:** headers present on `http://localhost:3000/`; Chromium loaded the terminal and portfolio with the CSP active and no CSP console violations.

**M7 - 404 page still used leftover green terminal accents (FIXED)**
- Changed `NotFoundPage.tsx` green accents to `sky-300`; also aligned the hero terminal `whoami` accent to `sky-300` for consistency with the unified blue/cyan/violet palette. No behavior change; tests pass.

**M8 - Stale/inaccurate documentation and test claims (FIXED)**
- `PROGRESS.md` had outdated test counts, claimed "no git repository" after the repo was pushed, contained the exposed credential, and carried a stale note that the local Compose admin password was under 10 characters / no admin existed. Rewritten to current verified state, with remaining gaps and exact evidence.
- `README.md` updated for V4/V5, `ClientIpResolver`/`TRUSTED_PROXIES`, CORS validation, API docs default, healthchecks, credential rotation/compromised-history note, test counts and links to new docs.
- `.env.example` updated for trusted proxies, admin placeholder behavior, API docs default note and new CORS validation; added `PRODUCTION_ENV.example`, `DEPLOYMENT.md`, `PRODUCTION_AUDIT.md`.
- Documented that no production deployment has occurred and that cloud/free-tier availability is not assumed.

### Low / verified with no code change required

- **SQL injection:** JPA repositories/derived queries and parameter binding are used; native test query is parameterized. No dynamic SQL from user input found.
- **XSS:** React escapes rendered content by default; no `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function` in source. Server-side contact text is sanitized/validated and stored as text; API outputs JSON. CSP added (M6).
- **Secrets in logs:** application logs reviewed; no passwords/tokens logged. Docker Compose passes secrets through environment variables, not command-line echo; docs avoid printing secret values. (Note: `mysql` CLI may warn about password on command line inside a container; that is a local admin/debug action, not application behavior.)
- **Session/CSRF design:** BCrypt password hashes; HttpOnly session cookie; session fixation protection; cookie-based CSRF with raw token via `/api/csrf`; CSRF exempt only for `/api/contact` (public, rate-limited). Admin endpoints are role-restricted and deny-by-default for unknown routes. API docs (when enabled) are intentionally public; prod default now disables them.
- **`.gitignore`:** `.env` and `.env.*` except `.env.example` are ignored; build outputs, logs and `.github/modernize/` ignored. Verified `.env` is untracked and not in `git ls-files`.
- **Dependency checks:** `npm audit` returned 0 vulnerabilities (including dev). Maven runtime tree reviewed; no OWASP dependency-check scan was run in this environment.
- **No moderation of admin-managed content:** admin can intentionally enter anything; validation/URL checks exist for URL fields. Placeholder content still shows marked UI; no placeholder content remains in the seeded public output.

---

## 3. Files changed in this audit pass

**Backend**
- `backend/src/main/java/com/purav/portfolio/security/ClientIpResolver.java` (new)
- `backend/src/main/java/com/purav/portfolio/controller/ContactController.java`
- `backend/src/main/java/com/purav/portfolio/config/AdminBootstrap.java`
- `backend/src/main/java/com/purav/portfolio/config/SecurityConfig.java`
- `backend/src/main/java/com/purav/portfolio/config/OpenApiConfig.java`
- `backend/src/main/java/com/purav/portfolio/controller/admin/AdminAuthController.java`
- `backend/src/main/java/com/purav/portfolio/exception/GlobalExceptionHandler.java`
- `backend/src/main/resources/application.properties`
- `backend/src/main/resources/application-prod.properties`
- `backend/src/main/resources/db/migration/V4__correct_preeminent_database.sql` (new)
- `backend/src/main/resources/db/migration/V5__training_timeline_clarification.sql` (new)
- Tests: `AdminBootstrapTest.java`, `PublicApiIntegrationTest.java`, `security/ClientIpResolverTest.java` (new), `config/SecurityConfigCorsTest.java` (new)

**Frontend**
- `frontend/nginx.conf`, `frontend/vercel.json`
- `frontend/src/components/sections/ContactSection.tsx`, `HeroSection.tsx`
- `frontend/src/pages/NotFoundPage.tsx`
- `frontend/src/utils/offlineSnapshot.ts`
- `frontend/src/admin/AdminLoginPage.test.tsx`

**Compose / environment / docs**
- `docker-compose.yml`, `.env.example`
- `README.md`, `PROGRESS.md` (rewritten/updated)
- `PRODUCTION_AUDIT.md`, `DEPLOYMENT.md`, `PRODUCTION_ENV.example` (new)

**Not changed:** `V1`-`V3` migration SQL (byte-identical), existing database volume/data, PREEMINENT repository, git history, local `.env` beyond the earlier admin password fix (not part of the tracked diff).

---

## 4. Database changes and safety

- **No destructive migrations.** V1-V3 were left untouched (checksum stability); V4 and V5 are additive, guarded `UPDATE`s that only match rows still holding the original seeded values, so admin edits are never overwritten.
- **Applied to the local Compose MySQL volume without reset:** backend logs show Flyway migrated from V3 to V4 and V5; `flyway_schema_history` has V1-V5 `success=1`. 5 projects and 31 technology rows remain; the only data mutations were the PREEMINENT chip update (`MySQL` → `PostgreSQL`) and the training description clarification. Contact audit rows were inserted and removed; admin row and existing contact message preserved.
- **No volume deletion:** `docker compose down -v` was never run; the `purav-os-mysql-data` volume and existing `admins`/content rows are intact.

---

## 5. Verified content against requirements

| Requirement | Verified state |
| --- | --- |
| Project order | `syllabusace` (featured, first) → `semantic-plagiarism-detection-agent` → `argumentor-ai` → `event-management-system` → `preeminent` (last); enforced server-side and in UI/offline snapshot |
| Verified links | SyllabusAce `https://github.com/PURAV1415/SyallabusAce` + `https://syallabyus-ace.vercel.app/`; ArguMentor `https://github.com/PURAV1415/ArguMentor` + `https://argu-mentor-eta.vercel.app`; Event `https://github.com/PURAV1415/EVENT-MANAGEMENT-SYSTEM` (no demo); PREEMINENT `https://github.com/PURAV1415/PREEMINENT` + `https://preeminent-drab.vercel.app`; Semantic has no public repo/demo (`NULL`) |
| Team/project facts | Event Management System marked team-developed; PREEMINENT personal contribution says frontend + backend as part of project team; Semantic plagiarism stack preserved as supplied (unverified, no public repo) |
| HYP | `Top 12 – HYP 7.0` (Top 12 of 50; not 8.0) |
| SIH | `SIH Internal Hackathon – 2024` and `– 2025`; descriptions say internal selection process (no national-round claim) |
| Frost AI | `3rd Prize – Frost AI`, organization `GDG HITAM`, technical-development contribution |
| Training | Full Stack Development Training description now states semesters 2-1 and 2-2; date fields remain `NULL` |
| Missing data | `image_url` for all 5 projects = `NULL`; `photo_url` = `NULL`; dates for HHC Co-lead, Training, Frost AI, HYP 7.0 = `NULL`; no invented dates/screenshots/profile photo |
| Placeholder output | No `Editable placeholder` text in seeded API output or rendered public page (marking logic remains for future drafts) |
| PREEMINENT stack | `React, Vite, TypeScript, Express.js, Prisma ORM, PostgreSQL` (matches current public repo Prisma schema) |
| Unicode | En/em dashes render intact in API/browser (e.g., `3rd Prize – Frost AI`) |

---

## 6. Residual risks and owner actions

1. **History contains the old dev credential.** Do not reuse it; rotate any account using it; no force-push performed. See `DEPLOYMENT.md` Step 6.
2. **No login rate limiting** by prior decision; only contact submissions are rate-limited (5 / 600 s, in-memory per instance). Put login throttling at the proxy/WAF for production. Login page copy is accurate.
3. **In-memory sessions, cache and rate limiter:** single backend instance is recommended; multi-instance needs shared store/sticky sessions.
4. **No email delivery / password-reset / registration UI:** contact inbox + `mailto:` replies only; rotation via re-bootstrap or BCrypt hash update.
5. **Remaining content gaps** listed above (screenshots, profile photo, four dates) and unverified Semantic Plagiarism stack.
6. **No production deployment yet:** managed MySQL, backend host, Vercel, DNS/TLS and secrets are owner-supplied; follow `DEPLOYMENT.md` and verify there. Do not assume free-tier services exist.
7. **Dependency checks:** `npm audit` clean at audit time; Maven versions reviewed but no full CVE scan; re-run audits periodically and enable Dependabot/automated alerts on GitHub.
8. **Audit changes are uncommitted** in the working tree as of this report; commit and push after review.

---

## 7. Deployment checklist

- [ ] Review diff and commit/push audit changes to `main`.
- [ ] Run `mvn -B -ntp test`, frontend tests/typecheck/build locally or in CI on the release commit.
- [ ] Provision managed MySQL 8 (TLS, dedicated DB/user, backups, region); never assume a free tier.
- [ ] Set backend production env from `PRODUCTION_ENV.example`: `SPRING_PROFILES_ACTIVE=prod`, DB vars, `CORS_ALLOWED_ORIGINS=https://<frontend-domain>`, `TRUSTED_PROXIES=<host proxy ranges>`, `COOKIE_SAME_SITE=None`, `COOKIE_SECURE=true`, `API_DOCS_ENABLED=false`.
- [ ] Deploy backend (Dockerfile or jar, Java 21), confirm `/actuator/health` is `UP`, and confirm Flyway V1-V5 applied (backup before first boot).
- [ ] First boot only: set strong `ADMIN_USERNAME` + unique 10+ character `ADMIN_PASSWORD` (not `change-me...`); log in; remove both env vars and redeploy.
- [ ] Rotate/replace any account that ever used the old exposed dev credential; document the rotation.
- [ ] Deploy frontend on Vercel with root `frontend`, `VITE_API_BASE_URL=https://<backend-domain>/api`, custom domain/TLS; update `CORS_ALLOWED_ORIGINS` if the origin changes.
- [ ] Verify `/` terminal → portfolio, 5 cards in order, links, HYP 7.0/SIH internal/Frost AI/training semesters, 404 SPA fallback.
- [ ] Verify admin login/CSRF/logout flow over HTTPS; session cookie `HttpOnly; Secure`; no Swagger when docs disabled; contact form rate-limit (6th returns `429`; spoofed headers do not bypass); no stack traces; no CSP violations.
- [ ] Configure uptime monitoring/alerts and backup restore testing; decide on proxy/WAF login throttling; never run `docker compose down -v` or reset the production database.
- [ ] When available, add real project screenshots, profile photo and the four missing dates via `/admin` or a new Flyway migration (`V6__...sql`), never by editing V1-V5.
