# SOCIALMAX --- ARCHITECTURE AND DATA MODEL

## Suggested monorepo

```text
SocialMax/
  client/
    src/
      app/
      components/
      features/
        auth/
        dashboard/
        accounts/
        composer/
        ai-studio/
        calendar/
        media-library/
        inbox/
        analytics/
        automations/
        settings/
      hooks/
      lib/
      styles/
  server/
    src/
      config/
      middleware/
      modules/
        auth/
        users/
        workspaces/
        social-accounts/
        posts/
        media/
        ai/
        publishing/
        analytics/
        inbox/
        automations/
        notifications/
      providers/
        ai/
        storage/
        social/
      utils/
      app.ts
      index.ts
  worker/
    src/
      queues/
      processors/
      jobs/
      index.ts
  docs/
  .env.example
  README.md
  PROGRESS.md
```

## Architecture principles

- React communicates with Express through `/api/v1`.
- Express owns authentication, authorization, validation and business
  rules.
- MongoDB stores structured application data.
- Google Drive stores archived media files.
- Optional Cloudinary/S3 adapter provides reliable public media
  delivery and transformations.
- Redis/BullMQ handles scheduled and long-running work.
- Provider adapters isolate external API differences.
- Never expose provider secrets to the browser.

## Main MongoDB collections

### User

- `_id`
- `email` (unique)
- `passwordHash`
- `name`
- `avatar`
- `emailVerifiedAt`
- `createdAt`, `updatedAt`

### Workspace

- `_id`
- `name`
- `slug`
- `ownerId`
- `timezone`
- `brandVoice`
- `brandGuidelines`
- `createdAt`, `updatedAt`

### WorkspaceMember

- `_id`
- `workspaceId`
- `userId`
- `role`: owner/admin/editor/viewer
- `status`
- unique compound index on workspaceId + userId

### SocialAccount

- `_id`
- `workspaceId`
- `provider`
- `providerAccountId`
- `displayName`
- `username`
- `accountType`
- `avatarUrl`
- `encryptedAccessToken`
- `encryptedRefreshToken`
- `tokenExpiresAt`
- `grantedScopes`
- `capabilities`
- `connectionStatus`
- `lastValidatedAt`
- timestamps

Do not return encrypted token fields in API responses. Consider a
separate encrypted credential collection.

### MediaAsset

- `_id`
- `workspaceId`
- `createdBy`
- `provider`: google_drive/cloudinary/s3/local_demo
- `providerFileId`
- `name`
- `mimeType`
- `sizeBytes`
- `width`, `height`, `durationSeconds`
- `thumbnailUrl` (if available)
- `deliveryUrl` (only when safe and valid)
- `folderId`
- `source`: upload/ai_generated/import
- `generationMetadata`
- `createdAt`

### Post

- `_id`
- `workspaceId`
- `createdBy`
- `title`
- `internalNotes`
- `status`
- `scheduledAt`
- `timezone`
- `approvalRequired`
- `approvedBy`
- `approvedAt`
- `createdAt`, `updatedAt`

### PostVariant

- `_id`
- `postId`
- `socialAccountId`
- `provider`
- `caption`
- `hashtags`
- `mediaAssetIds`
- `providerOptions`
- `status`
- `providerPostId`
- `publishedAt`
- `lastError`
- `attemptCount`

### PublishJob

- `_id`
- `postVariantId`
- `workspaceId`
- `scheduledAt`
- `status`
- `idempotencyKey`
- `attempts`
- `lastError`
- timestamps

### AIJob

- `_id`
- `workspaceId`
- `userId`
- `provider`
- `taskType`
- `inputSummary`
- `status`
- `result`
- `usage`
- `costEstimate`
- `error`
- timestamps

### Automation

- `_id`
- `workspaceId`
- `name`
- `enabled`
- `schedule`
- `timezone`
- `rules`
- `approvalMode`
- `lastRunAt`
- `nextRunAt`

### AutomationRun

- `_id`
- `automationId`
- `workspaceId`
- `status`
- `generatedPostId`
- `logs`
- `startedAt`
- `finishedAt`

### AnalyticsSnapshot

- `_id`
- `workspaceId`
- `socialAccountId`
- `postVariantId`
- `metricDate`
- `metrics`
- `source`
- `fetchedAt`

### AuditLog

- `_id`
- `workspaceId`
- `actorUserId`
- `action`
- `resourceType`
- `resourceId`
- `metadata`
- `createdAt`

Add indexes for workspaceId, status, scheduledAt, provider IDs and
common filter combinations. Use pagination for list endpoints.

## API conventions

Base path: `/api/v1`

Example route groups: - `/auth` - `/users/me` - `/workspaces` -
`/workspaces/:workspaceId/members` -
`/workspaces/:workspaceId/social-accounts` -
`/workspaces/:workspaceId/media` - `/workspaces/:workspaceId/ai` -
`/workspaces/:workspaceId/posts` - `/workspaces/:workspaceId/calendar` -
`/workspaces/:workspaceId/publishing` -
`/workspaces/:workspaceId/analytics` -
`/workspaces/:workspaceId/automations`

Use consistent JSON responses, validation errors, pagination metadata
and HTTP status codes. Validate all IDs and verify workspace membership
for every resource.

## Provider interfaces

Create interfaces such as: - `AITextProvider.generateText()` -
`AIImageProvider.generateImage()` - `AIVideoProvider.generateVideo()` -
`StorageProvider.upload()`, `list()`, `delete()`, `getDeliveryUrl()` -
`SocialProvider.getAuthUrl()`, `exchangeCode()`, `refreshToken()`,
`getAccount()`, `getCapabilities()`, `publish()`, `fetchAnalytics()`

Provider methods should return normalized internal results while
preserving provider-specific IDs and error details.
