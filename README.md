# SocialMax

Production-minded AI-powered multi-tenant social media management platform built with TypeScript, React, Vite, Express, MongoDB, and BullMQ.

> **Current Status:** Phases 0–13 Complete (Full-Stack SocialMax Foundation, Auth/RBAC, Google Drive Media, AI Studio, Post Composer & Approval, Social OAuth Adapters, BullMQ Queue, Calendar, Inbox, Analytics, Automations, and Production Hardening). See [PROGRESS.md](./PROGRESS.md) and [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

## Repository Structure

```text
socialmediamanager/
├── client/     # React + Vite + TypeScript + Tailwind CSS + TanStack Query + React Router
├── server/     # Express + TypeScript + Mongoose + Zod + Helmet + Pino (/api/v1)
├── worker/     # Standalone BullMQ background worker process
├── shared/     # @socialmax/shared domain constants, TypeScript types, and Zod schemas
├── docs/       # Architecture notes and provider documentation
├── docker-compose.yml
├── .env.example
└── PROGRESS.md
```

## Prerequisites

- **Node.js** 20+ (verified on Node.js v22.20.0, npm 10.9.3)
- **MongoDB** 7+ (optional for initial boot health diagnostics; required for persistence starting Phase 2)
- **Redis** 7+ (required for durable BullMQ scheduling; local dev supports an explicit non-durable fallback)

## Quick Start (Local Development)

1. **Copy environment variables**

   ```bash
   cp .env.example .env
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start MongoDB and Redis (recommended via Docker)**

   ```bash
   docker compose up -d
   ```

4. **Build shared package and start dev servers**

   ```bash
   npm run build -w shared
   npm run dev
   ```

   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api/v1/health`

## Verification Commands

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

## External Credentials Needed in Upcoming Phases

No external API keys are required for Phase 1. Configure these in `.env` as later phases are enabled:

- **Phase 4 (Google Drive Media Library):** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`
- **Phases 5–6 (AI Studio):** `GEMINI_API_KEY` and/or `OPENAI_API_KEY`
- **Phase 4/7 (Optional Public Media Delivery):** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Phase 8 (Social OAuth Adapters):** `META_APP_ID` / `META_APP_SECRET`, `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET`, `GOOGLE_YOUTUBE_CLIENT_ID` / `GOOGLE_YOUTUBE_CLIENT_SECRET`
