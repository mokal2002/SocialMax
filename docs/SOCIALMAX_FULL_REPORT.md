# SocialMax — Complete Architecture, UI Routes & API Reference

> This document provides a complete, accurate technical overview of **SocialMax** (a multi-tenant AI-powered social media management SaaS) for onboarding, architecture review, and AI-assisted development (e.g., ChatGPT).

---

## 1. Tech Stack & Monorepo Structure

SocialMax is a TypeScript npm-workspaces monorepo with 4 packages:

```text
socialmediamanager/
├── shared/     # @socialmax/shared — domain constants, TypeScript types, Zod schemas
├── server/     # @socialmax/server — Express 4 REST API (/api/v1), Mongoose, BullMQ producer, Pino
├── worker/     # @socialmax/worker — Standalone BullMQ background worker process
├── client/     # @socialmax/client — React 19 + Vite 6 + Tailwind CSS v4 + shadcn/ui + TanStack Query
├── docs/       # Deployment, provider, validation, and architecture documentation
├── docker-compose.yml   # Local MongoDB 7 + Redis 7-alpine
├── Dockerfile.server    # Multi-stage production API container
└── Dockerfile.worker    # Multi-stage production Worker container
```

**Core Technologies:**

- **Frontend:** React 19, Vite 6, React Router v7, TanStack Query v5, React Hook Form + Zod, Tailwind CSS v4, shadcn/ui (Radix UI primitives + Lucide icons + Sonner toasts), Recharts.
- **Backend:** Node.js 20+, Express 4, Mongoose 8 (MongoDB 7), Zod, Helmet, CORS, `express-rate-limit`, `bcryptjs`, `multer`, `ioredis`, BullMQ, Pino structured logging.
- **Shared Contracts:** `@socialmax/shared` exports Zod schemas and TypeScript types consumed by `server`, `worker`, and `client`.

---

## 2. Frontend Architecture & UI Routes (`client/`)

### App Shell, Theme & State

- **Entry & Routing:** `client/src/app/App.tsx` wraps the app in `QueryClientProvider`, `TooltipProvider`, `AuthProvider`, `BrowserRouter`, and `Toaster`.
- **Authentication Gate:** Unauthenticated users see `AuthPage` (Sign In & Register tabs). Authenticated users enter `AppShell` (`Sidebar` + `TopBar` + main content container).
- **Theming:** Supports **Light**, **Dark**, and **System** preferences (`client/src/hooks/useTheme.ts`), persisted in `localStorage` (`socialmax-theme`) with an inline pre-render script in `client/index.html` to prevent theme flash. Uses Tailwind CSS v4 CSS variables with a purple primary brand accent (`--primary`).
- **Responsive Layout:**
  - **Desktop (`lg+`):** Collapsible left `Sidebar` (persisted in `localStorage`) + sticky `TopBar` with workspace switcher dropdown, quick page search, system status badge, notifications dialog, theme switcher dropdown, and account menu.
  - **Mobile/Tablet:** Compact `TopBar` + slide-out `Sheet` navigation drawer.
- **Active Workspace State:** `AuthContext` (`client/src/features/auth/AuthContext.tsx`) stores the selected workspace ID in `localStorage` (`socialmax-active-workspace`) and provides `activeWorkspace`, `workspaces`, `setActiveWorkspaceId`, `refreshSession`, and `logout`.

### UI Routes

| Path           | Component                                    | Purpose                                                                                                                                                                                                                                                              |
| -------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`            | `OverviewPage`                               | Workspace metrics (connected accounts, scheduled/published posts, AI status), upcoming posts, AI suggestions, conditional infrastructure status, onboarding checklist, and optional Demo Preview toggle.                                                             |
| `/accounts`    | `SocialAccountsPage`                         | OAuth 2.0 channel connection status (Instagram, Facebook Pages, LinkedIn, YouTube, X, TikTok, Pinterest, Threads), connect/disconnect flows, and setup checklists.                                                                                                   |
| `/composer`    | `ComposerPage`                               | Multi-platform post editor, per-platform caption variants & live capability validation (`PLATFORM_CAPABILITY_RULES`), Media Library picker modal, approval submission/approval/rejection, scheduling, publish-now, and publish job history.                          |
| `/ai-studio`   | `AiStudioPage`                               | Provider-agnostic AI generation with **Text Copy** (caption, hashtags, ideas, repurpose, rewrite, shorten, expand, translate), **Image** (saves to Media Library), and **Video** (async job form) tabs, editable draft output, Send to Composer, and AI job history. |
| `/calendar`    | `CalendarPage`                               | Month, Week, and List views, status/platform filters, workspace timezone formatting (`Intl.DateTimeFormat`), and drag-and-drop post rescheduling (`PATCH /calendar/:postId/reschedule`).                                                                             |
| `/media`       | `MediaLibraryPage`                           | Private workspace media uploads (`multer` + magic-byte validation), Grid/List views, filename & MIME filters, Google Drive OAuth connection/disconnection, and asset deletion.                                                                                       |
| `/inbox`       | `InboxPage`                                  | Unified comments/mentions/messages list with platform filter, resolve action, and capability-gated reply action.                                                                                                                                                     |
| `/analytics`   | `AnalyticsPage`                              | Recharts AreaChart for Impressions & Engagements, platform filter, source attribution, Demo Preview toggle, and CSV export.                                                                                                                                          |
| `/automations` | `AutomationsPage`                            | Rule-based content automation CRUD, pause/resume, `approval_required` default (`auto_publish` restricted to Owner/Admin), manual `Run Now`, and auditable run history.                                                                                               |
| `/settings`    | `SettingsPage` + `IntegrationsConfigSection` | Workspace profile & brand voice, team members & RBAC roles, **UI-based API Keys / AI Models / OAuth App Credentials** management, audit log table, and Owner-only workspace & data deletion.                                                                         |

_(Unauthenticated state renders `AuthPage` with Sign In and Register tabs; unknown paths redirect to `/`.)_

---

## 3. Backend API Reference (`server/`, base path `/api/v1`)

All JSON endpoints share global middleware in `server/src/app.ts`: `requestContextMiddleware`, `helmet`, `cors` (`CLIENT_URL`, `credentials: true`), `cookieParser`, `express.json({ limit: "1mb" })`, `sanitizeRequestInputs` (strips `$` NoSQL operators and dotted keys), and `pinoHttp` logging with secret redaction.

Mutating endpoints (except `/auth/register` and `/auth/login`) enforce `requireCsrf` (double-submit `X-CSRF-Token` header matching the session's `csrfToken`). Workspace endpoints enforce `requireAuth` and `requireWorkspaceRole([...])`.

### Health

| Method | Endpoint               | Auth / Role | Description                                                                   |
| ------ | ---------------------- | ----------- | ----------------------------------------------------------------------------- |
| `GET`  | `/api/v1/health`       | Public      | Returns API, MongoDB, and Redis/BullMQ queue diagnostics + `demoModeEnabled`. |
| `GET`  | `/api/v1/health/ready` | Public      | Returns `200` if MongoDB is connected, `503` otherwise.                       |

### Authentication (`/api/v1/auth`)

| Method | Endpoint                              | Auth / CSRF                  | Description                                                                                                                                                                                |
| ------ | ------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST` | `/api/v1/auth/register`               | Public, Rate-limited         | Creates `User`, default `Workspace` (`<Name>'s Workspace` or explicit `workspaceName`, rejecting `workspaceName === password`), `WorkspaceMember` (`owner`), and HTTP-only session cookie. |
| `POST` | `/api/v1/auth/login`                  | Public, Rate-limited         | Verifies email/password (`bcryptjs`), sets HTTP-only session cookie, returns user, workspaces, and `csrfToken`.                                                                            |
| `GET`  | `/api/v1/auth/me`                     | `requireAuth`                | Returns current user, workspaces list, and `csrfToken`.                                                                                                                                    |
| `POST` | `/api/v1/auth/logout`                 | `requireAuth`, `requireCsrf` | Deletes current `Session` and clears cookie.                                                                                                                                               |
| `POST` | `/api/v1/auth/request-password-reset` | Public, Rate-limited         | Extension point for password reset requests.                                                                                                                                               |
| `POST` | `/api/v1/auth/verify-email`           | `requireAuth`, `requireCsrf` | Extension point for email verification.                                                                                                                                                    |

### Workspaces, Members & UI Integration Settings (`/api/v1/workspaces`)

| Method   | Endpoint                                              | Role / CSRF                    | Description                                                                                               |
| -------- | ----------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/workspaces`                                  | `requireAuth`                  | Lists workspaces the user belongs to.                                                                     |
| `POST`   | `/api/v1/workspaces`                                  | `requireAuth`, `requireCsrf`   | Creates a new workspace with the creator as `owner`.                                                      |
| `GET`    | `/api/v1/workspaces/:workspaceId`                     | `owner, admin, editor, viewer` | Fetches workspace details.                                                                                |
| `PATCH`  | `/api/v1/workspaces/:workspaceId`                     | `owner, admin`, `requireCsrf`  | Updates name, timezone, brandVoice, brandGuidelines.                                                      |
| `DELETE` | `/api/v1/workspaces/:workspaceId`                     | `owner`, `requireCsrf`         | Cascades permanent deletion across all workspace collections.                                             |
| `GET`    | `/api/v1/workspaces/:workspaceId/members`             | `owner, admin, editor, viewer` | Lists workspace members and roles.                                                                        |
| `POST`   | `/api/v1/workspaces/:workspaceId/members`             | `owner, admin`, `requireCsrf`  | Invites/adds an existing user by email with role.                                                         |
| `PATCH`  | `/api/v1/workspaces/:workspaceId/members/:memberId`   | `owner, admin`, `requireCsrf`  | Updates a member's role.                                                                                  |
| `DELETE` | `/api/v1/workspaces/:workspaceId/members/:memberId`   | `owner, admin`, `requireCsrf`  | Removes a non-owner member.                                                                               |
| `GET`    | `/api/v1/workspaces/:workspaceId/audit-logs`          | `owner, admin`                 | Lists recent workspace audit log entries.                                                                 |
| `GET`    | `/api/v1/workspaces/:workspaceId/integrations-config` | `owner, admin`                 | Returns masked status/hints for AI keys, models, Google Drive, and Social OAuth app configs.              |
| `PATCH`  | `/api/v1/workspaces/:workspaceId/integrations-config` | `owner, admin`, `requireCsrf`  | Saves/encrypts (AES-256-GCM) or clears (`null`) AI keys, models, and OAuth app credentials per workspace. |

### Media & Google Drive (`/api/v1/workspaces/:workspaceId/media` & `/api/v1/integrations/google-drive`)

| Method   | Endpoint                                                  | Role / CSRF                           | Description                                                                                                                    |
| -------- | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `GET`    | `/api/v1/workspaces/:workspaceId/media`                   | `owner, admin, editor, viewer`        | Lists workspace `MediaAsset`s (supports `q` and `mimeType` query params).                                                      |
| `POST`   | `/api/v1/workspaces/:workspaceId/media/upload`            | `owner, admin, editor`, `requireCsrf` | Multipart upload (`file`, max 50 MB) with magic-byte validation; stores in Google Drive if connected or `local_demo` fallback. |
| `DELETE` | `/api/v1/workspaces/:workspaceId/media/:mediaId`          | `owner, admin, editor`, `requireCsrf` | Deletes asset from storage provider and MongoDB.                                                                               |
| `GET`    | `/api/v1/workspaces/:workspaceId/media/drive/status`      | `owner, admin, editor, viewer`        | Returns Google Drive OAuth configuration & connection status.                                                                  |
| `POST`   | `/api/v1/workspaces/:workspaceId/media/drive/connect-url` | `owner, admin`, `requireCsrf`         | Generates Google Drive OAuth consent URL with persisted `OAuthState`.                                                          |
| `POST`   | `/api/v1/workspaces/:workspaceId/media/drive/disconnect`  | `owner, admin`, `requireCsrf`         | Disconnects Google Drive `StorageConnection`.                                                                                  |
| `GET`    | `/api/v1/integrations/google-drive/callback`              | OAuth callback                        | Exchanges Google OAuth code, encrypts tokens, and redirects to `/media`.                                                       |

### AI Studio (`/api/v1/workspaces/:workspaceId/ai`)

| Method | Endpoint                                                | Role / CSRF                                            | Description                                                                                               |
| ------ | ------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/workspaces/:workspaceId/ai/status`             | `owner, admin, editor, viewer`                         | Reports Gemini, OpenAI, and Video provider availability for the workspace.                                |
| `GET`  | `/api/v1/workspaces/:workspaceId/ai/history`            | `owner, admin, editor, viewer`                         | Lists recent `AIJob` records.                                                                             |
| `GET`  | `/api/v1/workspaces/:workspaceId/ai/jobs/:jobId`        | `owner, admin, editor, viewer`                         | Fetches a specific `AIJob`.                                                                               |
| `POST` | `/api/v1/workspaces/:workspaceId/ai/jobs/:jobId/cancel` | `owner, admin, editor`, `requireCsrf`                  | Cancels an async AI job.                                                                                  |
| `POST` | `/api/v1/workspaces/:workspaceId/ai/generate-text`      | `owner, admin, editor`, `requireCsrf`, `aiRateLimiter` | Generates structured text (caption, hashtags, variants) via Gemini or OpenAI using workspace brand voice. |
| `POST` | `/api/v1/workspaces/:workspaceId/ai/generate-image`     | `owner, admin, editor`, `requireCsrf`, `aiRateLimiter` | Generates an image and saves it as a private `MediaAsset` (`source: "ai_generated"`).                     |
| `POST` | `/api/v1/workspaces/:workspaceId/ai/generate-video`     | `owner, admin, editor`, `requireCsrf`, `aiRateLimiter` | Async video job endpoint (requires external `AIVideoProvider`; rejects if unconfigured).                  |

### Posts & Publishing (`/api/v1/workspaces/:workspaceId/posts` & `/publishing`)

| Method   | Endpoint                                                        | Role / CSRF                           | Description                                                                                                 |
| -------- | --------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/workspaces/:workspaceId/posts`                         | `owner, admin, editor, viewer`        | Lists posts and their platform `PostVariant`s.                                                              |
| `POST`   | `/api/v1/workspaces/:workspaceId/posts`                         | `owner, admin, editor`, `requireCsrf` | Creates a draft post and platform variants.                                                                 |
| `PATCH`  | `/api/v1/workspaces/:workspaceId/posts/:postId`                 | `owner, admin, editor`, `requireCsrf` | Updates post title/variants.                                                                                |
| `POST`   | `/api/v1/workspaces/:workspaceId/posts/:postId/submit-approval` | `owner, admin, editor`, `requireCsrf` | Moves post to `awaiting_approval` and creates workspace notifications.                                      |
| `POST`   | `/api/v1/workspaces/:workspaceId/posts/:postId/approve`         | `owner, admin`, `requireCsrf`         | Approves post for scheduling/publishing.                                                                    |
| `POST`   | `/api/v1/workspaces/:workspaceId/posts/:postId/reject`          | `owner, admin`, `requireCsrf`         | Returns post to `draft` with feedback.                                                                      |
| `POST`   | `/api/v1/workspaces/:workspaceId/posts/:postId/schedule`        | `owner, admin, editor`, `requireCsrf` | Validates variants, creates idempotent `PublishJob`s, and enqueues delayed BullMQ jobs (or `dev_fallback`). |
| `POST`   | `/api/v1/workspaces/:workspaceId/posts/:postId/publish-now`     | `owner, admin, editor`, `requireCsrf` | Executes immediate publish attempt via `PlatformPublishExecutor`.                                           |
| `POST`   | `/api/v1/workspaces/:workspaceId/posts/:postId/cancel-schedule` | `owner, admin, editor`, `requireCsrf` | Cancels scheduled `PublishJob`s and reverts post status.                                                    |
| `DELETE` | `/api/v1/workspaces/:workspaceId/posts/:postId`                 | `owner, admin, editor`, `requireCsrf` | Deletes post and its variants.                                                                              |
| `GET`    | `/api/v1/workspaces/:workspaceId/publishing/jobs`               | `owner, admin, editor, viewer`        | Lists `PublishJob` queue/execution history.                                                                 |

### Calendar, Notifications, Analytics, Inbox & Automations

| Method   | Endpoint                                                             | Role / CSRF                                   | Description                                                                     |
| -------- | -------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/workspaces/:workspaceId/calendar`                           | `owner, admin, editor, viewer`                | Lists calendar posts (supports `status` and `provider` filters).                |
| `PATCH`  | `/api/v1/workspaces/:workspaceId/calendar/:postId/reschedule`        | `owner, admin, editor`, `requireCsrf`         | Reschedules post and queued `PublishJob`s in UTC.                               |
| `GET`    | `/api/v1/workspaces/:workspaceId/notifications`                      | `owner, admin, editor, viewer`                | Lists workspace notifications.                                                  |
| `POST`   | `/api/v1/workspaces/:workspaceId/notifications/:notificationId/read` | `owner, admin, editor, viewer`, `requireCsrf` | Marks a notification as read.                                                   |
| `POST`   | `/api/v1/workspaces/:workspaceId/notifications/read-all`             | `owner, admin, editor, viewer`, `requireCsrf` | Marks all workspace notifications as read.                                      |
| `GET`    | `/api/v1/workspaces/:workspaceId/analytics`                          | `owner, admin, editor, viewer`                | Lists `AnalyticsSnapshot`s (`from`, `to`, `provider`) and account capabilities. |
| `GET`    | `/api/v1/workspaces/:workspaceId/analytics/export.csv`               | `owner, admin, editor, viewer`                | Downloads analytics snapshots as CSV.                                           |
| `GET`    | `/api/v1/workspaces/:workspaceId/inbox`                              | `owner, admin, editor, viewer`                | Lists `InboxItem`s (`provider`, `status`) with capability flags.                |
| `POST`   | `/api/v1/workspaces/:workspaceId/inbox/:itemId/resolve`              | `owner, admin, editor`, `requireCsrf`         | Marks an inbox item resolved.                                                   |
| `POST`   | `/api/v1/workspaces/:workspaceId/inbox/:itemId/reply`                | `owner, admin, editor`, `requireCsrf`         | Saves a reply if the linked `SocialAccount` supports `capabilities.replies`.    |
| `GET`    | `/api/v1/workspaces/:workspaceId/automations`                        | `owner, admin, editor, viewer`                | Lists `Automation` rules and `AutomationRun` history.                           |
| `POST`   | `/api/v1/workspaces/:workspaceId/automations`                        | `owner, admin, editor`, `requireCsrf`         | Creates an automation rule (`auto_publish` restricted to `owner`/`admin`).      |
| `POST`   | `/api/v1/workspaces/:workspaceId/automations/:automationId/pause`    | `owner, admin, editor`, `requireCsrf`         | Pauses an automation rule.                                                      |
| `POST`   | `/api/v1/workspaces/:workspaceId/automations/:automationId/resume`   | `owner, admin, editor`, `requireCsrf`         | Resumes an automation rule.                                                     |
| `POST`   | `/api/v1/workspaces/:workspaceId/automations/:automationId/run-now`  | `owner, admin, editor`, `requireCsrf`         | Executes an automation run and generates a draft `Post`.                        |
| `DELETE` | `/api/v1/workspaces/:workspaceId/automations/:automationId`          | `owner, admin`, `requireCsrf`                 | Deletes an automation rule.                                                     |

### Social Accounts & OAuth (`/api/v1/workspaces/:workspaceId/social-accounts` & `/api/v1/integrations`)

| Method   | Endpoint                                                                | Role / CSRF                    | Description                                                                                              |
| -------- | ----------------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/workspaces/:workspaceId/social-accounts`                       | `owner, admin, editor, viewer` | Lists connected `SocialAccount`s and per-provider setup status.                                          |
| `POST`   | `/api/v1/workspaces/:workspaceId/social-accounts/:provider/connect-url` | `owner, admin`, `requireCsrf`  | Generates OAuth URL (`meta`, `linkedin`, `youtube`) using workspace UI config or `.env`.                 |
| `DELETE` | `/api/v1/workspaces/:workspaceId/social-accounts/:accountId`            | `owner, admin`, `requireCsrf`  | Disconnects account and deletes encrypted `SocialCredential`.                                            |
| `GET`    | `/api/v1/integrations/:provider/callback`                               | OAuth callback                 | Exchanges code, discovers accounts, encrypts tokens in `SocialCredential`, and redirects to `/accounts`. |

---

## 4. MongoDB Data Models (`server/src/models/`)

19 Mongoose models provide strict multi-tenant workspace isolation (`workspaceId` indexed on all workspace-scoped models):

- **Identity & Tenancy:** `User`, `Session` (TTL on `expiresAt`), `Workspace`, `WorkspaceMember` (unique `(workspaceId, userId)`), `WorkspaceIntegrationConfig`, `AuditLog`.
- **Media & Storage:** `StorageConnection` (encrypted Drive tokens), `MediaAsset`.
- **Social Channels:** `OAuthState` (TTL on `expiresAt`), `SocialAccount` (capabilities & status), `SocialCredential` (separated encrypted OAuth tokens).
- **Content & Publishing:** `Post`, `PostVariant`, `PublishJob` (unique `idempotencyKey`).
- **AI, Inbox, Analytics & Automations:** `AIJob`, `InboxItem`, `AnalyticsSnapshot`, `Automation`, `AutomationRun`, `Notification`.

---

## 5. Security & Production Readiness

- **Authentication:** `bcryptjs` password hashing, HTTP-only `SameSite=Lax` session cookies (hashed SHA-256 in `Session` collection), and double-submit `X-CSRF-Token` validation on state-changing routes.
- **Encryption at Rest:** `server/src/utils/tokenEncryption.ts` uses **AES-256-GCM** (`TOKEN_ENCRYPTION_KEY`) for `StorageConnection`, `SocialCredential`, and `WorkspaceIntegrationConfig` secrets. Plaintext secrets are never returned to the browser.
- **Input & Query Hardening:** Zod schema validation on all bodies (`validateBody`), `sanitizeRequestInputs` stripping `$` operator keys and dotted paths, `helmet` security headers, `cors` origin allowlist, and Pino log redaction for `authorization`, `cookie`, `password`, `accessToken`, `refreshToken`, `apiKey`, and `secret`.

---

## 6. Known Limitations (Current Real-World Status)

See `docs/REAL_WORLD_VALIDATION.md` for the full audit:

- **Worker Execution:** `worker/src/index.ts` connects to BullMQ (`socialmax-publishing`) but currently acknowledges jobs without yet invoking `publishing.service.ts` job execution.
- **Live Social Publishing:** `DefaultPlatformPublishExecutor` throws `LIVE_PUBLISH_REQUIRES_APPROVED_APP`; live outbound Graph API / LinkedIn / YouTube publishing calls are not yet wired.
- **Public Media Delivery & Video AI:** Instagram production publishing requires adding a public HTTPS `StorageProvider` (Cloudinary/S3), and AI video generation (`UnconfiguredVideoProvider`) requires an external `AIVideoProvider` adapter.
- **Live Inbox/Analytics Sync & Cron Automations:** Inbox replies, analytics snapshots, and automation runs currently persist/run inside MongoDB; live social webhook/polling sync and background cron triggers are not yet wired.
