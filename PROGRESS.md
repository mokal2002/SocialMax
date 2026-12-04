# SocialMax — Build Progress

## Phase 0 — Repository inspection and plan

- [x] Inspected existing repository (`README.md`, `SocialMax_Antigravity_Prompt_Pack/`, `.git`)
- [x] Confirmed local toolchain (Node.js v22.20.0, npm 10.9.3, Git 2.51.0, Docker CLI available; local MongoDB/Redis services not running by default)
- [x] Defined monorepo structure (`shared/`, `server/`, `worker/`, `client/`, `docs/`)
- [x] Created `docs/ARCHITECTURE.md`, `.env.example`, `.gitignore`, `.prettierignore`, `docker-compose.yml`, and `PROGRESS.md`

## Phase 1 — Project foundation

- [x] Root workspace config (`package.json`, `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc`)
- [x] `shared/` package (`@socialmax/shared`) with domain constants, `HealthResponseSchema`, `ApiErrorResponseSchema`, and unit tests
- [x] `server/` package (`@socialmax/server`) with Express `/api/v1/health` & `/api/v1/health/ready`, Zod env validation, Pino logger with secret redaction, Helmet, CORS allowlist, centralized error handler, Mongoose connector, Redis/BullMQ queue health probe, and integration tests (`mongodb-memory-server` + `supertest`)
- [x] `worker/` package (`@socialmax/worker`) with BullMQ worker skeleton, Redis connectivity check, explicit non-durable dev fallback mode, and unit tests
- [x] `client/` package (`@socialmax/client`) with React 19, Vite, TypeScript, Tailwind CSS v4, TanStack Query, React Router, responsive AppShell (deep-navy sidebar + mobile `<dialog>` drawer), TopBar (workspace modal, quick jump search, dark/light theme toggle, Help `<dialog>`, Notifications `<dialog>`, Account `<dialog>`), Overview page wired to `/api/v1/health`, and honest module preview routes
- [x] Verification: `format:check`, `lint`, `typecheck`, `test` (9 tests across 4 packages), `build`, and live browser verification of `http://localhost:5173` + `/api/v1/health`

### Phase 1 Notes & Limitations

- Local MongoDB (`127.0.0.1:27017`) and Redis (`127.0.0.1:6379`) were not running on the host machine during live dev server startup; server tests verified connected MongoDB behavior via `mongodb-memory-server`, and live dev server verification confirmed honest `degraded` MongoDB reporting and `dev_fallback` queue reporting. Start MongoDB + Redis via `docker compose up -d` for connected local persistence and durable BullMQ scheduling.

## Phase 2 — Authentication and workspace tenancy

- [x] Shared auth & workspace Zod schemas ([shared/src/schemas/auth.ts](shared/src/schemas/auth.ts))
- [x] Mongoose models (`User`, `Session` with TTL index, `Workspace`, `WorkspaceMember` with unique compound index, `AuditLog`)
- [x] Security middleware (`bcrypt` password hashing, HTTP-only `SameSite=Lax` session cookies, per-session `X-CSRF-Token` verification, `express-rate-limit` on `/api/v1/auth`, server-side `requireWorkspaceRole`)
- [x] REST endpoints: `/api/v1/auth/*` (register, login, me, logout, reset/verify extension points) and `/api/v1/workspaces/*` (CRUD, member invite/role update/remove, audit logs)
- [x] Frontend `AuthProvider`, `AuthPage` (React Hook Form + Zod), `TopBar` Workspace Switcher & Create Workspace modal, `SettingsPage` (workspace settings, brand voice, members & roles, audit log, confirmation dialog)
- [x] Verification: `format:check`, `lint` (0 warnings), `typecheck`, `test` (12 tests across 4 workspaces including `mongodb-memory-server` isolation & RBAC tests), `build`

## Phase 3 — Dashboard and navigation

- [x] Reusable `DemoBanner` and `EmptyState` components with explicit `DEMO` badges and live/empty toggle
- [x] `OverviewPage` with metric cards, upcoming posts, onboarding checklist, AI suggestion panel, and live `/api/v1/health` status
- [x] `SocialAccountsPage` with 8 platform integration cards, capability badges, and Setup Checklist modal
- [x] `ComposerPage` with multi-platform selector, per-platform variant editor, and character limit validation
- [x] `AiStudioPage` with 6-tab tool selector, workspace brand voice integration, editable demo draft, and Send to Composer flow
- [x] `CalendarPage`, `MediaLibraryPage`, `InboxPage`, `AnalyticsPage` (Recharts + CSV export), and `AutomationsPage`
- [x] Verification: `format:check`, `lint`, `typecheck`, `test`, and `build`

## Phase 4 — Google Drive integration and Media Library

- [x] Shared media & Drive status schemas ([shared/src/schemas/media.ts](shared/src/schemas/media.ts))
- [x] AES-256-GCM token encryption ([tokenEncryption.ts](server/src/utils/tokenEncryption.ts)) and file safety (`validateUploadedMediaFile`, magic-byte verification, `NoopMalwareScanner` extension point in [fileSafety.ts](server/src/utils/fileSafety.ts))
- [x] `StorageProvider` abstraction with `GoogleDriveStorageProvider` (multipart + resumable >=5 MB upload, `drive.file` scope, private by default) and `LocalDevStorageProvider` fallback for local dev
- [x] `MediaAsset`, `StorageConnection`, and `OAuthState` MongoDB models plus `/api/v1/workspaces/:workspaceId/media/*` and `/api/v1/integrations/google-drive/callback` routes
- [x] Interactive `MediaLibraryPage` with Drive status/setup checklist, upload, search, type filter, grid/list layout, and delete confirmation dialog
- [x] Verification: `format:check`, `lint`, `typecheck`, `test` (14 tests across 4 workspaces), `build`

## Phase 5 — AI Studio: text generation

- [x] Shared AI text generation schemas ([shared/src/schemas/ai.ts](shared/src/schemas/ai.ts))
- [x] `AITextProvider` abstraction with `GeminiTextProvider` (`@google/genai` structured JSON output) and `OpenAiTextProvider`, plus truthfulness & brand voice prompt guardrails
- [x] `AIJob` MongoDB model, workspace/user rate limiting (`aiRateLimiter`), and `/api/v1/workspaces/:workspaceId/ai/*` endpoints (`status`, `history`, `generate-text`)
- [x] Wired `AiStudioPage` to live AI status, generation, editable draft output, generation history, and `Send to Composer`
- [x] Verification: `format:check`, `lint`, `typecheck`, `test` (18 tests across 4 workspaces), `build`

## Phase 6 — AI image and video generation

- [x] `AIImageProvider` (`GeminiImageProvider` via `@google/genai` `generateImages`, `OpenAiImageProvider`) and `AIVideoProvider` (`UnconfiguredVideoProvider` — never simulates fake videos)
- [x] `AIJob` extended with `mediaAssetId`, `providerJobId`, `costEstimate`, and `cancelled` status
- [x] Endpoints: `POST /ai/generate-image` (saves `MediaAsset` with `source: "ai_generated"`), `POST /ai/generate-video` (`202` async with mandatory `confirmBillable: true`), `GET /ai/jobs/:jobId`, `POST /ai/jobs/:jobId/cancel`
- [x] Added Image Generation and Async Video Generation tabs to `AiStudioPage`
- [x] Verification: `format:check`, `lint`, `typecheck`, `test`, and `build`

## Phase 7 — Post composer and content variants

- [x] Shared post schemas and `PLATFORM_CAPABILITY_RULES` + `validateVariantAgainstPlatformRules` ([shared/src/schemas/posts.ts](shared/src/schemas/posts.ts))
- [x] `Post` and `PostVariant` Mongoose models with workspace isolation and media ownership checks
- [x] `/api/v1/workspaces/:workspaceId/posts/*` CRUD + `submit-approval`, `approve`, `reject` endpoints with server-enforced RBAC
- [x] Upgraded `ComposerPage` with draft persistence, Media Library picker modal, per-platform variant editor, live validation, and approval workflow controls
- [x] Verification: `format:check`, `lint`, `typecheck`, `test` (19 tests across 4 workspaces), `build`

## Phase 8 — Social account OAuth and adapters

- [x] Verified official OAuth 2.0 endpoints & scopes and documented Meta, LinkedIn, and YouTube in `docs/providers/`
- [x] Shared `SocialAccountSummary`, `AccountCapabilities`, and `ProviderSetupStatus` schemas ([shared/src/schemas/social.ts](shared/src/schemas/social.ts))
- [x] `SocialAccount` and separated encrypted `SocialCredential` Mongoose models (`AES-256-GCM`)
- [x] `SocialProviderAdapter` interface + `MetaSocialProvider`, `LinkedInSocialProvider`, and `YouTubeSocialProvider` adapters
- [x] `/api/v1/workspaces/:workspaceId/social-accounts/*` & `/api/v1/integrations/:provider/callback` routes with state validation, RBAC, and disconnect/revoke
- [x] Wired `SocialAccountsPage` to live provider status, connected accounts, Setup Checklist modal, and Disconnect confirmation
- [x] Verification: `format:check`, `lint`, `typecheck`, `test`, and `build`

## Phase 9 — Publishing queue and scheduling

- [x] Shared `SchedulePostInput` & `PublishJobSummary` schemas ([shared/src/schemas/publishing.ts](shared/src/schemas/publishing.ts))
- [x] `PublishJob` Mongoose model with unique `idempotencyKey` and `queueMode` (`bullmq_redis` / `dev_fallback`)
- [x] Idempotent `executePublishJob` with atomic locking, transient vs permanent error handling, exponential backoff metadata, and `partially_published` parent status computation
- [x] `/posts/:postId/schedule`, `/publish-now`, `/cancel-schedule`, and `/publishing/jobs` routes with BullMQ enqueueing when Redis is configured
- [x] Added Schedule, Publish Now, Cancel Schedule, and Publishing Queue & Job History panel to `ComposerPage`
- [x] Verification: `format:check`, `lint`, `typecheck`, `test`, and `build`

## Phase 10 — Calendar and notifications

- [x] `Notification` Mongoose model + `/api/v1/workspaces/:workspaceId/notifications/*` routes (automatic notifications on post approval submission & approval)
- [x] `/api/v1/workspaces/:workspaceId/calendar` & `PATCH /calendar/:postId/reschedule` (UTC persistence, updates both `Post` and queued `PublishJob`)
- [x] Upgraded `CalendarPage` with month/week/list views, status & platform filters, workspace timezone display (`Intl.DateTimeFormat`), and drag-and-drop rescheduling
- [x] Wired `TopBar` notification bell with unread indicator and clickable notification links
- [x] Verification: `format:check`, `lint`, `typecheck`, `test`, and `build`

## Phase 11 — Inbox and analytics

- [x] `AnalyticsSnapshot` and `InboxItem` Mongoose models
- [x] `/api/v1/workspaces/:workspaceId/analytics` & `/analytics/export.csv` endpoints with source attribution & freshness timestamps
- [x] `/api/v1/workspaces/:workspaceId/inbox` (`resolve` and capability-gated `reply` returning `403 CAPABILITY_UNAVAILABLE` when account lacks `replies`)
- [x] Wired `AnalyticsPage` and `InboxPage` to live APIs with honest empty/demo toggles
- [x] Verification: `format:check`, `lint`, `typecheck`, `test`, and `build`

## Phase 12 — Automation

- [x] Shared automation schemas ([shared/src/schemas/automations.ts](shared/src/schemas/automations.ts))
- [x] `Automation` and `AutomationRun` Mongoose models with quiet hours, timezone, and `approval_required` default
- [x] `/api/v1/workspaces/:workspaceId/automations/*` routes enforcing Owner/Admin-only `auto_publish`, pause/resume skipping, and auditable `AutomationRun` + `AuditLog` entries
- [x] Wired `AutomationsPage` to live rules, pause/resume, Run Now, and auditable run history
- [x] Verification: `format:check`, `lint`, `typecheck`, `test`, and `build`

## Phase 13 — Production hardening and release

- [x] NoSQL operator sanitization middleware ([sanitize.ts](server/src/middleware/sanitize.ts)) + strict production env validation
- [x] Owner-only workspace data deletion (`DELETE /api/v1/workspaces/:workspaceId` cascading across all workspace collections + `SettingsPage` confirmation dialog)
- [x] Production container Dockerfiles ([Dockerfile.server](Dockerfile.server), [Dockerfile.worker](Dockerfile.worker)) and deployment guide ([docs/DEPLOYMENT.md](docs/DEPLOYMENT.md))
- [x] Security & deletion integration tests ([deletion.test.ts](server/src/modules/workspaces/deletion.test.ts))
- [x] Final verification: `format:check`, `lint`, `typecheck`, `test`, and `build`

## UI Redesign — shadcn/ui, Light/Dark/System Themes & Responsive Layout

- [x] Installed shadcn/ui primitives (`Button`, `Card`, `Badge`, `Input`, `Textarea`, `Label`, `Select`, `Dialog`, `Sheet`, `DropdownMenu`, `Tabs`, `Tooltip`, `Table`, `Avatar`, `Skeleton`, `Separator`, `sonner` Toaster) with Tailwind CSS v4 purple brand tokens in [client/src/styles/index.css](client/src/styles/index.css)
- [x] Added Light, Dark, and System theme support with zero-flash pre-render script in [client/index.html](client/index.html) and [client/src/hooks/useTheme.ts](client/src/hooks/useTheme.ts)
- [x] Redesigned [AppShell.tsx](client/src/components/layout/AppShell.tsx), collapsible desktop [Sidebar.tsx](client/src/components/layout/Sidebar.tsx) (mobile `Sheet`), and [TopBar.tsx](client/src/components/layout/TopBar.tsx) (workspace switcher, theme menu, notifications, account menu, diagnostics dialog)
- [x] Removed temporary phase/build-progress labels from user-facing UI while preserving `DemoBanner` and genuine infrastructure diagnostics
- [x] Migrated all pages: Auth, Overview, Social Accounts, Composer, AI Studio, Calendar, Media Library, Unified Inbox, Analytics, Automations, and Settings

## Connected AI Content Creation Experience

- [x] Extended `GenerateAiTextInputSchema` and `AiTextResultSchema` in [shared/src/schemas/ai.ts](shared/src/schemas/ai.ts) + [aiTextProvider.ts](server/src/providers/ai/aiTextProvider.ts) for campaign objectives, keywords to include, hashtags to avoid, CTA, and multiple variations
- [x] Redesigned [ComposerPage.tsx](client/src/features/composer/ComposerPage.tsx) as the central workspace with Post Setup, Content Editor, Hashtags, CTA, Media Attachments, Platform-Specific Tabs & Live Previews, Unsaved Changes protection, and Approval/Scheduling workflow
- [x] Added [AiAssistantSheet.tsx](client/src/features/composer/AiAssistantSheet.tsx) inside Composer with 11 AI actions, editable preview (Replace / Append / Add Hashtags / Apply CTA / Apply Platform Variants / Copy / Regenerate), and Recent AI Outputs reuse
- [x] Added [MediaPickerDialog.tsx](client/src/features/composer/MediaPickerDialog.tsx) (Media Library, direct Upload, AI Image Generation) and [ScheduleDialog.tsx](client/src/features/composer/ScheduleDialog.tsx)
- [x] Connected AI Studio, Calendar, Media Library, Dashboard, Inbox, Analytics, and Automations directly into Composer via `ComposerHandoffState`
