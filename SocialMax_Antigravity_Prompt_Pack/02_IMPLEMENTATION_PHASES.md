# SOCIALMAX --- IMPLEMENTATION PHASES

Use this as the execution plan. Complete one phase at a time. Do not
skip acceptance gates.

## Phase 0 --- Repository inspection and plan

- Inspect current files, package managers and existing code.
- Confirm Node.js version and available services.
- Propose monorepo structure.
- Create `PROGRESS.md`, architecture notes and `.env.example`.
- Do not delete existing files without approval.

Acceptance: - Clear plan and folder structure. - No secrets committed. -
Setup instructions documented.

## Phase 1 --- Project foundation

Create a monorepo: - `client/` React + Vite + TypeScript. - `server/`
Express + TypeScript. - `worker/` BullMQ worker. - shared
validation/types package if useful.

Implement: - lint/format scripts - environment validation - health
endpoint - MongoDB connection - error middleware - frontend routing and
app shell - responsive sidebar and top navigation

Acceptance: - frontend and backend start locally - `/api/v1/health`
returns healthy status - frontend can call backend - no TypeScript or
lint errors

## Phase 2 --- Authentication and workspace tenancy

Implement: - registration, login, logout - password hashing with Argon2
or bcrypt - secure session/token strategy - email verification and
password reset extension points - workspace creation - invite/member
model and roles - workspace switcher - server-side workspace
authorization

Acceptance: - user can register/login/logout - workspace data is
isolated - unauthorized workspace access is rejected - authentication
tests pass

## Phase 3 --- Dashboard and navigation

Build: - Overview - Social Accounts - Create Post - AI Studio -
Calendar - Media Library - Inbox - Analytics - Automations - Settings

Use clearly labelled demo data until live integrations exist. Add empty
states and onboarding prompts.

Acceptance: - all routes work - navigation is responsive - no dead
buttons - demo labels are visible

## Phase 4 --- Google Drive integration and Media Library

Implement: - Google OAuth connect/disconnect - select or create a
SocialMax folder - upload media - list and search files - store file
metadata and Drive file IDs in MongoDB - thumbnails/preview where
supported - delete confirmation - token refresh and revoked-token
handling

Acceptance: - upload and list work with a real configured Google
account - no public sharing by default - large uploads use resumable
upload where appropriate - Drive errors are visible and recoverable

## Phase 5 --- AI Studio: text generation

Implement provider abstraction for Gemini and/or OpenAI: - caption
generation - hashtags - post ideas - rewrite/shorten/expand/translate -
platform-specific variants - tone, language, audience and brand voice -
generation history - usage tracking and rate limits

Acceptance: - provider key remains server-side - user can edit and save
generated draft - invalid provider configuration produces a helpful
error - AI results are not auto-published

## Phase 6 --- AI image and video generation

Implement provider adapters: - image generation request and result
handling - video generation as asynchronous job - progress/status
polling - save generated assets to media library/Drive - cost/usage
estimates where provider exposes them - user confirmation before
expensive generation

Acceptance: - generated assets are stored and linked to the correct
workspace - generation failures are recoverable - video jobs do not
block HTTP requests - no provider is hard-coded into business logic

## Phase 7 --- Post composer and content variants

Implement: - caption editor - media picker - platform selector -
per-platform caption/media variants - preview cards - draft save -
validation against platform capability rules - approval workflow

Acceptance: - one post can have distinct platform variants - validation
explains unsupported formats - draft persistence works - approval
permissions are enforced

## Phase 8 --- Social account OAuth and adapters

Start with Meta (Facebook Pages and eligible Instagram professional
accounts), then LinkedIn, YouTube, and others based on access.

For each provider: - official OAuth - state/nonce validation - token
encryption at rest - token refresh/reconnect flow - account identity and
capabilities - disconnect/revoke handling - setup checklist for app
review and permissions

Acceptance: - no password collection - no fake connected status -
missing permission is explained - token secrets never reach the browser

## Phase 9 --- Publishing queue and scheduling

Implement: - BullMQ queue and worker - scheduled publishing -
per-platform publish jobs - idempotency and duplicate prevention -
transient retry with exponential backoff - permanent error handling -
cancellation/rescheduling - publish logs and status timeline

Acceptance: - a test job publishes only once - failed platform does not
mark all platforms failed - status is based on actual provider
response - scheduled job survives server restart when Redis is
configured

## Phase 10 --- Calendar and notifications

Implement month/week/list views, drag/drop rescheduling, filters,
approval indicators, notifications and timezone handling.

Acceptance: - dates are stored consistently (UTC) and displayed in
workspace timezone - drag/drop updates backend - notification links open
the correct post

## Phase 11 --- Inbox and analytics

Implement only features supported by the connected provider
permissions: - comments/messages/mentions - reply actions where
supported - analytics snapshots - post/account performance - date range
filters - CSV export initially; PDF optional

Acceptance: - unsupported features are labelled unavailable - analytics
show source and last-updated time - no fabricated metrics

## Phase 12 --- Automation

Build rule-based workflows: - recurring content plan - AI draft
generation - optional media generation - approval queue - publish after
approval or explicitly enabled auto-publish - quiet hours and timezone -
pause/resume - run history and failure alerts

Acceptance: - automation cannot publish unless workspace owner/admin
enables it - human approval is default - pause stops future queued
work - each run is auditable

## Phase 13 --- Production hardening and release

- security review
- load and failure testing
- backup/restore procedure
- logs and monitoring
- deployment configuration
- production environment guide
- API quota and cost controls
- privacy and data deletion workflows

Acceptance: - clean production build - documented deployment - secrets
managed outside source control - test suite passes - known limitations
documented
