# SocialMax — Production Deployment & Operations Guide

## Architecture Overview

- **Frontend (`client/dist`):** Static React + Vite bundle deployed to a static host/CDN (Cloudflare Pages, Vercel, Netlify, or Nginx) proxying `/api/v1` to the Express API.
- **API Server (`server/dist`):** Node.js 22 LTS Express service behind HTTPS load balancer (`Dockerfile.server`).
- **Background Worker (`worker/dist`):** Long-running BullMQ worker process (`Dockerfile.worker`) connected to managed Redis.
- **Databases:** Managed MongoDB (Atlas or self-hosted replica set) + Managed Redis (Upstash, Redis Cloud, or Elasticache).

## Required Production Environment Variables

Configure via a secret manager (never commit `.env` to source control):

- `NODE_ENV=production`
- `PORT=5000`
- `CLIENT_URL=https://app.yourdomain.com`
- `MONGODB_URI=mongodb+srv://...`
- `REDIS_URL=rediss://...`
- `ENABLE_DEV_QUEUE_FALLBACK=false` (enforced by startup validation in production)
- `SESSION_SECRET=<random 64-char hex string>`
- `TOKEN_ENCRYPTION_KEY=<random 32+ byte secret>`
- `ENABLE_DEMO_MODE=false`
- Provider keys as enabled (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `META_APP_ID`, `META_APP_SECRET`, `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `GOOGLE_YOUTUBE_CLIENT_ID`, `GOOGLE_YOUTUBE_CLIENT_SECRET`).

All OAuth redirect URIs must use `https://` in production and match each developer console configuration.

## Build & Index Initialization

```bash
npm ci
npm run build
```

Mongoose schemas define compound and TTL indexes (`Session.expiresAt`, `OAuthState.expiresAt`, `WorkspaceMember(workspaceId, userId)`, `SocialAccount(workspaceId, provider, providerAccountId)`, `PublishJob.idempotencyKey`). Ensure `autoIndex` or an explicit index sync job runs on deployment.

## Health Checks & Monitoring

- **Liveness:** `GET /api/v1/health` returns JSON diagnostics for API, MongoDB, and BullMQ/Redis queue status.
- **Readiness:** `GET /api/v1/health/ready` returns `200` only when MongoDB is connected (`503` otherwise).
- **Queue Monitoring:** Monitor Redis memory usage and `socialmax-publishing` BullMQ `waiting`, `active`, `failed`, and `delayed` job counts.
- **Structured Logs:** Pino emits JSON logs with automatic redaction for `authorization`, `cookie`, `password`, `accessToken`, `refreshToken`, `apiKey`, and `secret`.

## Backup, Restore & Rollback

1. **MongoDB Backups:** Enable continuous point-in-time backups (or scheduled `mongodump` snapshots) before schema or release rollouts.
2. **Redis:** Configure RDB + AOF persistence (`appendonly yes`) so delayed BullMQ jobs survive restarts.
3. **Rollback:** Re-deploy the previous immutable container image tag (`Dockerfile.server` / `Dockerfile.worker`) and static `client/dist` artifact.

## Known Limitations

- **Public Media Delivery:** Google Drive files remain private by default; platforms requiring a publicly fetchable media URL (e.g. Instagram Graph API) require configuring a public delivery `StorageProvider` (Cloudinary/S3) before live publishing.
- **AI Video Generation:** Requires plugging in an approved external `AIVideoProvider` adapter; unconfigured environments reject video jobs rather than simulating output.
- **Platform App Reviews:** Meta (`pages_manage_posts`, `instagram_content_publish`), LinkedIn (`w_member_social` / Community Management), and YouTube (`youtube.upload`) require platform-specific developer app approvals for public production accounts.
