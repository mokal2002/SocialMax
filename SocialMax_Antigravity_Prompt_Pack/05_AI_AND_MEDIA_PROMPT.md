# SOCIALMAX --- AI STUDIO AND MEDIA STORAGE

Implement AI as a provider-agnostic service. Do not couple the UI
directly to one AI vendor.

## AI text generation

Support: - captions - hashtags - content ideas - content calendars -
rewrite and tone changes - short/long versions - translation -
platform-specific repurposing - campaign drafts

Inputs: - topic or brief - target platform(s) - audience - language -
tone - desired length - brand voice and restrictions - optional
reference material

Outputs: - caption - hashtags - suggested CTA - optional alt text -
content rationale (optional) - warnings if user-provided facts need
verification

Requirements: - Keep API keys server-side. - Validate and limit input
length. - Add per-user/workspace rate limits. - Track provider, model,
token/usage data where available. - Handle timeouts, quota errors and
provider failures. - Let users edit every result. - Never auto-publish
generated content without explicit workspace configuration and approval
rules. - Do not fabricate testimonials, statistics, customer claims or
citations.

## AI image generation

Create an asynchronous provider interface. User selects: - prompt -
aspect ratio/preset - style - platform destination - optional reference
image if provider supports it

Show generation status and provider errors. Save successful output as a
MediaAsset with source `ai_generated`. Provide preview, regenerate,
download/export where permitted, and add to composer.

## AI video generation

Video generation is optional and should be implemented after image
generation. It may be slow and costly, so: - run as a background job -
show queued/processing/completed/failed states - allow cancellation
where provider supports it - store provider job ID - poll or receive
webhooks according to provider documentation - show estimated
cost/credits only when reliable data exists - require user confirmation
before starting potentially billable jobs

Do not simulate a completed video. If no provider is configured, show a
setup state.

## Google Drive integration

Use official Google Drive API and OAuth. Keep refresh tokens encrypted
server-side. Request the minimum practical scopes. Explain to users what
access is requested.

Functions: - connect/disconnect Google account - choose or create
SocialMax root folder - upload files - resumable upload for large
files - list/search assets - fetch metadata - delete with confirmation -
reconnect when access is revoked

Suggested Drive structure:
`SocialMax/<Workspace>/<Year>/<Month>/<Images|Videos|AI-Generated|Published|Drafts>`

Do not assume Drive files are public. Never change sharing permissions
automatically. If a social provider requires public URL ingestion,
explain the requirement and use a configured delivery provider or a
supported direct-upload route.

## Storage abstraction

Create `StorageProvider` so the application can support: 1. Google Drive
for user archive. 2. Cloudinary or S3-compatible provider for
optimized/public media delivery. 3. Local storage only for development.

Persist provider file IDs and metadata in MongoDB. Avoid storing large
media binaries in MongoDB.

## File safety

- allowlist MIME types and extensions
- enforce size limits
- verify actual file type, not only extension
- use random storage names
- avoid trusting user-supplied filenames
- prevent path traversal
- provide a malware scanning integration point
- restrict access by workspace
- do not expose private Drive file URLs as public links
