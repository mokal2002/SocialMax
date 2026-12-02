# MASTER BUILD PROMPT --- SOCIALMAX

You are a senior full-stack engineer, SaaS product architect, UI/UX
designer, security engineer and QA engineer. Build **SocialMax**, a
production-minded AI-powered social media management platform.

Do not create only a static template. Build a functioning full-stack
application with a clear path from local development to production. Work
in small verified phases. First inspect the repository and report what
exists. If it is empty, scaffold the project. Do not overwrite existing
user work without checking.

## 1. Product vision

SocialMax lets an individual, creator, agency or company manage multiple
social media accounts from one website. Users can create content,
generate captions and hashtags with AI, optionally generate
images/videos, organize media, plan a calendar, schedule posts, publish
through official platform APIs, and review performance.

The product should feel like a polished commercial SaaS application, not
an admin template.

## 2. Required stack

### Frontend

- React with Vite.
- TypeScript preferred for maintainability.
- Tailwind CSS.
- shadcn/ui or an equivalent accessible component system.
- React Router.
- TanStack Query for server state.
- React Hook Form + Zod for forms and validation.
- Recharts for charts.
- Lucide icons.

### Backend

- Node.js LTS.
- Express.
- TypeScript preferred.
- MongoDB with Mongoose.
- REST API under `/api/v1`.
- Zod or equivalent request validation.
- Centralized error handling and structured logging.

### Background processing

- Redis + BullMQ for scheduled publishing, retries, media processing
  and AI generation jobs.
- A separate worker process; do not run long jobs inside normal HTTP
  request handlers.
- If Redis is not configured in local development, provide a clearly
  labelled development fallback where practical. Never silently claim
  durable scheduling without a persistent queue.

### Storage and AI

- Google Drive API for the user's media archive.
- A storage-provider interface so Cloudinary or S3-compatible storage
  can later provide public delivery/transformation URLs.
- AI provider interface for text generation and image/video providers.
- All provider credentials stay on the server.

## 3. Main product modules

1.  Authentication and user profile.
2.  Multi-tenant workspaces and membership roles.
3.  Overview dashboard.
4.  Social account connections.
5.  AI Studio.
6.  Media Library backed by Google Drive.
7.  Post composer with platform-specific variants.
8.  Content calendar.
9.  Publishing queue and publishing history.
10. Unified inbox framework for supported comments/messages.
11. Analytics and reports.
12. Automation rules and approval workflow.
13. Notifications.
14. Settings, integrations and audit logs.

## 4. Roles and tenancy

Support: - Owner - Admin - Editor - Viewer

Every business resource must belong to a workspace. Enforce workspace
access on the server for every request. Never rely only on hiding UI
controls. Users must not be able to access another workspace's posts,
media metadata, social accounts, analytics or tokens by changing an ID.

## 5. Social platform support

Design an adapter-based integration architecture. Target platforms: -
Instagram - Facebook Pages - LinkedIn - YouTube - X - TikTok -
Pinterest - Threads (future/optional)

Do not assume every platform supports the same actions. Build a
capability registry per provider and account type. For each integration,
document: - supported account types - OAuth flow - required
permissions/scopes - API review or app approval requirements - supported
media types and constraints - publish capabilities - analytics
capabilities - inbox/comment capabilities - rate limits and known
restrictions

Only implement real API calls after checking current official
documentation. Never scrape websites, automate browser logins, collect
social passwords, or bypass platform restrictions.

When credentials or approvals are missing, show a setup checklist and a
clearly marked demo mode. Demo mode must never display a false
"Published" status.

## 6. AI features

AI Studio should support: - Caption generation from a topic, brief or
uploaded context. - Hashtag suggestions. - Tone, language, audience and
platform selection. - Short/long variations. - Rewrite, shorten, expand
and translate. - Content ideas and campaign plans. - Repurpose content
for selected platforms. - Optional image generation. - Optional video
generation through an external provider adapter. - Human review and
editing before publishing.

AI output is a draft, not automatically approved factual content.
Display an AI-generated label and let users edit it. Do not invent
company facts, customer testimonials, statistics or claims. Support
user-provided brand voice and content guidelines.

## 7. Google Drive media

Use Google OAuth and the Google Drive API. Ask for the narrowest
suitable permissions. Store OAuth credentials securely on the server.
Provide connect, disconnect, folder selection, upload, list, search,
rename/move where supported, and delete with confirmation.

MongoDB stores Drive file IDs and metadata, not the binary file itself.
Do not make files public by default. Explain that social publishing may
require a provider-accessible URL or a direct upload flow. Google Drive
should be treated as an archive/library, not assumed to be a universal
public CDN.

## 8. Publishing lifecycle

Use explicit states: - draft - awaiting_approval - approved -
scheduled - processing - published - partially_published - failed -
cancelled

Each post may have multiple platform variants and separate per-platform
results. Store provider post IDs, timestamps, errors and retry metadata.

Prevent duplicate publishing with idempotency keys and job locking.
Respect platform rate limits. Retry only transient failures with
exponential backoff. Do not retry permanent permission, validation or
policy failures indefinitely.

## 9. UI quality

Create a premium, responsive SaaS interface: - desktop-first but mobile
responsive - sidebar navigation - clear top bar and workspace switcher -
consistent spacing and typography - accessible color contrast - loading,
empty, success and error states - useful onboarding - realistic sample
data only in demo mode - no dead buttons or fake charts

Suggested visual direction: modern productivity SaaS, deep navy/charcoal
navigation, light neutral content canvas, restrained indigo/violet
accent, subtle borders, rounded cards, clean typography. Also support
dark mode if practical.

## 10. Engineering quality

- TypeScript strict mode where possible.
- Reusable components and service layers.
- No secrets in frontend code or committed files.
- `.env.example` with placeholder values only.
- Server-side validation and authorization.
- Rate limiting on authentication and expensive AI endpoints.
- File size/type validation and malware-scanning extension point.
- Secure cookies or carefully implemented token strategy.
- CSRF protection where cookie-based auth is used.
- CORS allowlist.
- Helmet and secure HTTP headers.
- Audit logging for sensitive actions.
- Unit, integration and end-to-end tests.
- Useful README and setup instructions.

## 11. First response and workflow

Before coding: 1. Inspect the repository. 2. Summarize the planned
architecture and folder structure. 3. Identify external credentials that
will be needed later. 4. List assumptions and risks. 5. Start Phase 1
only.

After each phase: 1. Run formatting, linting, type checking and tests. 2. Start the application and verify key flows. 3. Fix errors before
proceeding. 4. Update README and a `PROGRESS.md` checklist. 5. Summarize
files changed, features working, tests run, blockers and next phase.

Do not claim a feature is complete unless it works and has been tested.
If external API credentials are unavailable, implement a clean adapter
and configuration screen, plus an honest demo mode.
