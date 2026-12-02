# SocialMax Architecture Notes

## Overview

SocialMax is a multi-tenant AI-powered social media management SaaS built as a TypeScript npm-workspaces monorepo:

- `client/` — React 19 + Vite + TypeScript + Tailwind CSS + TanStack Query + React Router
- `server/` — Node.js + Express + TypeScript + Mongoose + Zod + Helmet + Pino structured logging
- `worker/` — Standalone BullMQ worker process for scheduled publishing, retries, media processing, and async AI jobs
- `shared/` (`@socialmax/shared`) — Shared Zod schemas, TypeScript types, and domain constants (post states, roles, platform capability keys)

## Architectural Boundaries

1. **API & Authorization**: Express exposes REST endpoints under `/api/v1`. Every business resource belongs to a `workspaceId`, and workspace membership + role checks (`owner`, `admin`, `editor`, `viewer`) are enforced server-side.
2. **Provider Adapters**: AI (`AITextProvider`, `AIImageProvider`, `AIVideoProvider`), Storage (`StorageProvider`), and Social Platforms (`SocialProvider`) are abstracted behind interfaces in `server/src/providers/` so vendor APIs never leak into controllers or UI components.
3. **Media & Drive Policy**: Google Drive acts as the user's private media archive (storing Drive file IDs and metadata in MongoDB, never binary blobs, and never auto-publicizing files). Public/CDN delivery for platforms requiring accessible URLs uses a separate `StorageProvider` adapter (Cloudinary/S3) or direct upload flows.
4. **Queue & Durability**: Scheduled publishing and long-running AI/media tasks belong in `worker/` via Redis + BullMQ. If Redis is absent in local dev, an explicit development fallback warning is surfaced rather than silently pretending durability.
5. **Truthfulness & Demo Mode**: When platform credentials or app approvals are missing, accounts/integrations show a setup checklist and clearly marked `DEMO` state. Demo mode never reports a real `Published` status.

## MongoDB Collections (Planned across Phases 2-12)

- `users`, `workspaces`, `workspacemembers`
- `socialaccounts`, `socialcredentials` (encrypted OAuth tokens isolated from API DTOs)
- `mediaassets`, `posts`, `postvariants`, `publishjobs`
- `aijobs`, `automations`, `automationruns`, `analyticssnapshots`, `auditlogs`, `notifications`
