# SocialMax — Stage 2: Real-World Validation Checklist

This document audits every subsystem of SocialMax against **actual codebase implementation, local environment configuration, and test evidence** (without assuming unit/mock tests prove live external integration).

## Classification Legend

- **Implemented and tested with a real external service** — Verified end-to-end against a live external service or running local infrastructure.
- **Implemented but not yet configured** — Production-ready integration code exists, but `.env` credentials/infrastructure are not yet configured or started locally.
- **Implemented but only tested with mocks** — Verified in automated tests using `mongodb-memory-server`, mocked `fetch`, mocked providers, or `dev_fallback` mode; not yet verified against live services.
- **Not implemented or incomplete** — Stubbed, explicitly disabled/rejected, or missing a live external adapter/worker wiring.

---

## 1. Frontend and Backend Startup

| Check                                                                   | Classification                             | Evidence & Notes                                                                                                                                                 |
| ----------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo build (`shared`, `server`, `worker`, `client`)                 | **Implemented but only tested with mocks** | `npm run build` succeeds across all 4 workspaces (`shared` emits `dist/` consumed by `server`, `worker`, `client`).                                              |
| Frontend Vite dev server (`http://localhost:5173`) & `/api` proxy       | **Implemented but not yet configured**     | Configured in `client/vite.config.ts` (proxies `/api` to `http://127.0.0.1:5000`); `App.test.tsx` renders in `jsdom` only. Not yet started against live backend. |
| Backend Express API (`http://localhost:5000/api/v1`)                    | **Implemented but not yet configured**     | `server/src/index.ts` & `server/src/app.ts` implemented; `.env` does not exist yet in repo root.                                                                 |
| Standalone Worker (`worker/src/index.ts`)                               | **Implemented but only tested with mocks** | `worker.test.ts` verifies `dev_fallback` mode; live Redis BullMQ boot not yet run locally.                                                                       |
| Health & Readiness endpoints (`/api/v1/health`, `/api/v1/health/ready`) | **Implemented but only tested with mocks** | Tested in `health.test.ts` with `supertest` + `mongodb-memory-server`; not yet verified against live MongoDB + Redis.                                            |

**Validation Steps:**

- [ ] Create `.env` from `.env.example` with local development secrets.
- [ ] Run `npm run dev` and confirm `server` (`5000`), `worker`, and `client` (`5173`) all start without errors.
- [ ] Verify `GET http://localhost:5000/api/v1/health` and `GET http://localhost:5000/api/v1/health/ready` return `200` with MongoDB `connected` and Redis `bullmq_redis`.

---

## 2. MongoDB and Redis Connectivity

| Check                                                                      | Classification                             | Evidence & Notes                                                                                                                                               |
| -------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Docker Compose local stack (`mongo:7`, `redis:7-alpine`)                   | **Implemented but not yet configured**     | Defined in `docker-compose.yml` (`socialmax-mongodb` on `27017`, `socialmax-redis` on `6379`), but containers are not started yet (`27017` and `6379` closed). |
| Mongoose connection & schema/TTL indexes (`server/src/config/database.ts`) | **Implemented but only tested with mocks** | All 19 server integration tests run against `mongodb-memory-server`, not a real `mongo:7` instance.                                                            |
| Redis BullMQ health probe (`server/src/config/queue.ts`)                   | **Implemented but only tested with mocks** | `getQueueHealthStatus` connects via `ioredis` and runs `PING`; only fallback/disconnected paths have been exercised so far.                                    |

**Validation Steps:**

- [ ] Run `docker compose up -d` and confirm `socialmax-mongodb` and `socialmax-redis` are healthy.
- [ ] Confirm `GET /api/v1/health/ready` returns `200` and `/api/v1/health` reports `mode: "bullmq_redis"`, `durable: true`.

---

## 3. Authentication and Workspace Isolation

| Check                                                                              | Classification                             | Evidence & Notes                                                                                                                   |
| ---------------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Signup, Login, Logout, Refresh (`auth.service.ts`, `auth.controller.ts`)           | **Implemented but only tested with mocks** | Uses `bcryptjs`, `Session` model, and HTTP-only cookies; tested in `auth.test.ts` via `supertest` + `mongodb-memory-server`.       |
| CSRF double-submit cookie protection (`requireCsrf` in `middleware/auth.ts`)       | **Implemented but only tested with mocks** | Verified in `auth.test.ts` and `deletion.test.ts`; not yet verified end-to-end in a live browser session.                          |
| Multi-tenant workspace RBAC (`owner`, `admin`, `editor`, `viewer`)                 | **Implemented but only tested with mocks** | Verified across `posts.test.ts`, `automations.test.ts`, `deletion.test.ts` using `mongodb-memory-server`.                          |
| Owner-only cascading workspace deletion (`DELETE /api/v1/workspaces/:workspaceId`) | **Implemented but only tested with mocks** | Verified in `deletion.test.ts` (`200` for Owner, `403` for Admin); not yet exercised from `SettingsPage.tsx` against live MongoDB. |

**Validation Steps:**

- [ ] Sign up and log in via `http://localhost:5173/auth` in a real browser; verify cookies, session persistence across page reload, and logout.
- [ ] Create two workspaces and confirm cross-workspace data isolation and role-based UI/API restrictions.

---

## 4. Google Drive OAuth and Real Media Uploads

| Check                                                                                               | Classification                             | Evidence & Notes                                                                                                                                               |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google Drive OAuth URL, code exchange, token refresh (`googleDriveProvider.ts`)                     | **Implemented but not yet configured**     | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_DRIVE_ROOT_FOLDER_ID` are unset; OAuth flow has not been tested against Google's live OAuth endpoints. |
| Google Drive upload (multipart & resumable >5MB), list, delete                                      | **Implemented but only tested with mocks** | Implemented in `googleDriveProvider.ts`; `media.test.ts` tests `localDevStorageProvider` and mocked storage/DB only.                                           |
| Local dev storage fallback (`localDevStorageProvider.ts`) & magic-byte validation (`fileSafety.ts`) | **Implemented but only tested with mocks** | Tested in `media.test.ts` with `mongodb-memory-server`; not yet tested via multipart browser upload in `MediaLibraryPage.tsx`.                                 |
| Public HTTPS media delivery adapter (Cloudinary/S3 for Instagram)                                   | **Not implemented or incomplete**          | `CLOUDINARY_*` placeholders exist in `.env.example`, and `docs/DEPLOYMENT.md` notes a public delivery `StorageProvider` is not yet wired.                      |

**Validation Steps:**

- [ ] Test local fallback upload in `MediaLibraryPage.tsx` (image/video upload, MIME validation, delete).
- [ ] Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` and complete a real Google Drive OAuth connection + file upload/list/delete.

---

## 5. Gemini AI Caption, Hashtag, and Image Generation

| Check                                                                                    | Classification                         | Evidence & Notes                                                                                                                                         |
| ---------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gemini text/caption/hashtag structured JSON generation (`GeminiTextProvider`)            | **Implemented but not yet configured** | Uses `@google/genai` (`gemini-3-flash-preview` default) with `responseJsonSchema`; `GEMINI_API_KEY` is unset, and `ai.test.ts` uses mocked AI providers. |
| Gemini image generation (`GeminiImageProvider`)                                          | **Implemented but not yet configured** | Uses `@google/genai` (`imagen-4.0-generate-001`); `GEMINI_API_KEY` is unset, and `ai.test.ts` uses mocked providers.                                     |
| OpenAI text/image fallback providers (`openaiTextProvider.ts`, `openaiImageProvider.ts`) | **Implemented but not yet configured** | `OPENAI_API_KEY` is unset; not tested against live OpenAI API.                                                                                           |
| AI video generation (`UnconfiguredVideoProvider` in `videoProvider.ts`)                  | **Not implemented or incomplete**      | Explicitly throws `AI_VIDEO_PROVIDER_NOT_CONFIGURED` (`400`) until an external `AIVideoProvider` adapter is integrated.                                  |

**Validation Steps:**

- [ ] Set `GEMINI_API_KEY` in `.env` and test caption/hashtag generation and image generation from `AiStudioPage.tsx` and `ComposerPage.tsx`.
- [ ] Verify `AIJob` persistence and usage metadata in MongoDB, and confirm graceful error handling when quota/timeouts occur.

---

## 6. Social Account OAuth Configuration

| Check                                                                    | Classification                             | Evidence & Notes                                                                                                 |
| ------------------------------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Meta (Facebook Page & Instagram Business) OAuth (`metaProvider.ts`)      | **Implemented but not yet configured**     | `META_APP_ID` / `META_APP_SECRET` unset; `socialAccounts.test.ts` uses mocked `fetch`.                           |
| LinkedIn OAuth (`linkedinProvider.ts`)                                   | **Implemented but not yet configured**     | `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` unset; `socialAccounts.test.ts` uses mocked `fetch`.             |
| YouTube OAuth (`youtubeProvider.ts`)                                     | **Implemented but not yet configured**     | `GOOGLE_YOUTUBE_CLIENT_ID` / `GOOGLE_YOUTUBE_CLIENT_SECRET` unset; `socialAccounts.test.ts` uses mocked `fetch`. |
| Encrypted credential storage (`SocialCredential` + `tokenEncryption.ts`) | **Implemented but only tested with mocks** | AES-256-GCM encryption verified in unit/integration tests with `mongodb-memory-server`.                          |
| Other platforms (e.g., X/Twitter, TikTok)                                | **Not implemented or incomplete**          | No provider adapters exist under `server/src/providers/social/` for X or TikTok.                                 |

**Validation Steps:**

- [ ] Configure Meta, LinkedIn, or YouTube developer app credentials in `.env` (using authorized test accounts only).
- [ ] Complete OAuth connect, account discovery, capability flags, and disconnect in `SocialAccountsPage.tsx`.

---

## 7. Post Scheduling and Publishing Queue

| Check                                                                                                                               | Classification                             | Evidence & Notes                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Post creation, per-platform variants, approval gate, idempotent `PublishJob` creation (`posts.service.ts`, `publishing.service.ts`) | **Implemented but only tested with mocks** | Verified in `posts.test.ts` and `publishing.test.ts` using `mongodb-memory-server` and injected mock `PlatformPublishExecutor`.                                         |
| BullMQ job enqueueing to Redis (`tryEnqueueBullMqJob` in `publishing.service.ts`)                                                   | **Implemented but not yet configured**     | Enqueues to `socialmax-publishing` when `REDIS_URL` is reachable; falls back to `dev_fallback` when Redis is down. Not yet tested with live Redis.                      |
| Standalone BullMQ worker execution (`worker/src/index.ts`)                                                                          | **Not implemented or incomplete**          | `worker/src/index.ts` currently only logs `"Processed worker job"` and returns `{ acknowledgedAt }`; it does **not** yet invoke `publishing.service.ts` job execution.  |
| Live outbound social publishing (`DefaultPlatformPublishExecutor` in `publishing.service.ts`)                                       | **Not implemented or incomplete**          | `DefaultPlatformPublishExecutor.publishVariant` throws `LIVE_PUBLISH_REQUIRES_APPROVED_APP`; real Graph API / LinkedIn / YouTube publish calls are not yet implemented. |

**Validation Steps:**

- [ ] Verify scheduling a post enqueues a real delayed job in Redis `socialmax-publishing` and creates a `PublishJob` document in MongoDB.
- [ ] Wire `worker/src/index.ts` to execute `PublishJob` state transitions (using safe dry-run/test executors until live platform app approvals are granted).

---

## 8. Calendar, Inbox, and Analytics

| Check                                                                               | Classification                             | Evidence & Notes                                                                                                                          |
| ----------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Calendar listing & rescheduling (`calendar.route.ts`, `CalendarPage.tsx`)           | **Implemented but only tested with mocks** | Verified in `calendar.test.ts` with `mongodb-memory-server`; not yet tested in live UI against MongoDB.                                   |
| Inbox listing, resolve, local reply persistence (`inbox.route.ts`, `InboxPage.tsx`) | **Implemented but only tested with mocks** | Persists replies/resolutions in MongoDB `InboxItem`; live social comment/DM webhook or polling sync is **Not implemented or incomplete**. |
| Analytics snapshots & CSV export (`analytics.route.ts`, `AnalyticsPage.tsx`)        | **Implemented but only tested with mocks** | Verified in `analytics.test.ts` with `mongodb-memory-server`; live platform metrics ingestion/sync is **Not implemented or incomplete**.  |

**Validation Steps:**

- [ ] Test Calendar drag/reschedule and filters in `CalendarPage.tsx` against live MongoDB.
- [ ] Verify `AnalyticsPage.tsx` chart rendering and CSV download (`/api/v1/workspaces/:workspaceId/analytics/export.csv`).

---

## 9. Automation Execution

| Check                                                                                                                 | Classification                             | Evidence & Notes                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Automation CRUD, pause/resume, RBAC (`auto_publish` restricted to Owner/Admin), manual run (`automations.service.ts`) | **Implemented but only tested with mocks** | Verified in `automations.test.ts` with `mongodb-memory-server`; creates `AutomationRun` and draft `Post` in MongoDB.                    |
| Cron-based background automation scheduler                                                                            | **Not implemented or incomplete**          | `scheduleCron` and `quietHours` are stored on `Automation`, but no background cron runner in `worker/` triggers them automatically yet. |

**Validation Steps:**

- [ ] Create, pause/resume, and trigger an automation in `AutomationsPage.tsx`, verifying `AutomationRun` history and generated draft posts in MongoDB.

---

## 10. Security and Production Deployment

| Check                                                                                                          | Classification                             | Evidence & Notes                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `helmet`, `cors`, `express-rate-limit`, `sanitizeRequestInputs`, Pino redaction                                | **Implemented but only tested with mocks** | `deletion.test.ts` verifies NoSQL `$` operator rejection (`400`); rate limiting and CORS headers not yet load-tested against live deployment. |
| Production `env.ts` validation (blocks placeholder secrets & `ENABLE_DEV_QUEUE_FALLBACK=true` in `production`) | **Implemented but only tested with mocks** | Enforced in `server/src/config/env.ts` `superRefine`; not yet booted with `NODE_ENV=production`.                                              |
| Multi-stage Dockerfiles (`Dockerfile.server`, `Dockerfile.worker`) & `docs/DEPLOYMENT.md`                      | **Implemented but not yet configured**     | Dockerfiles written, not yet built with `docker build` or run in a production-like container stack.                                           |

**Validation Steps:**

- [ ] Run `docker build -f Dockerfile.server .` and `docker build -f Dockerfile.worker .` to verify clean container builds.
- [ ] Boot in `NODE_ENV=production` with real 32+ char secrets against MongoDB + Redis and verify `/api/v1/health/ready`.
