# SOCIALMAX --- SECURITY, TESTING AND DEPLOYMENT

## Security baseline

- Hash passwords with Argon2id or bcrypt using secure parameters.
- Use secure, HTTP-only, SameSite cookies if using cookie sessions;
  implement CSRF protection.
- If using JWT, use short-lived access tokens and a secure
  refresh-token rotation strategy.
- Enforce workspace authorization on every server endpoint.
- Encrypt third-party OAuth tokens at rest.
- Keep all API keys on the backend.
- Use environment variables or a secret manager.
- Never commit `.env`.
- Configure CORS with explicit allowed origins.
- Use Helmet and rate limiting.
- Validate and sanitize inputs.
- Protect against NoSQL injection and mass assignment.
- Restrict upload types and sizes.
- Use safe file names and private storage defaults.
- Add audit logs for account connections, publishing, role changes and
  destructive actions.
- Provide account disconnect and user/workspace data deletion
  workflows.
- Avoid logging secrets, access tokens, passwords or sensitive
  payloads.

## Environment variables

Create `.env.example` with placeholders, not real secrets. Include only
variables actually used, such as:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/socialmax
REDIS_URL=redis://127.0.0.1:6379
SESSION_SECRET=replace_me
TOKEN_ENCRYPTION_KEY=replace_me

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
GOOGLE_DRIVE_ROOT_FOLDER_ID=

GEMINI_API_KEY=
OPENAI_API_KEY=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

META_APP_ID=
META_APP_SECRET=
META_REDIRECT_URI=

LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=
LINKEDIN_REDIRECT_URI=

GOOGLE_YOUTUBE_CLIENT_ID=
GOOGLE_YOUTUBE_CLIENT_SECRET=
YOUTUBE_REDIRECT_URI=
```

Add provider-specific variables only when the corresponding integration
is implemented. Validate required configuration at startup and show a
helpful message.

## Testing

Use: - unit tests for services and utilities - integration tests for API
routes and authorization - provider adapter tests with mocked HTTP
clients - frontend component tests - end-to-end tests for critical flows

Critical scenarios: 1. User registration/login/logout. 2. Workspace
isolation. 3. Role permissions. 4. Google Drive OAuth and upload (mock
and real-config test). 5. AI generation success, timeout and quota
failure. 6. Post draft and platform variants. 7. Schedule and cancel a
post. 8. Worker restart and job recovery. 9. Duplicate publish
prevention. 10. Partial success across multiple platforms. 11.
Expired/revoked social token. 12. Upload validation and unauthorized
media access.

## Deployment

Document a practical deployment architecture: - React frontend on a
static hosting provider or web server. - Express API on a
Node-compatible host. - Worker as a separate long-running process. -
Managed MongoDB. - Managed Redis. - Google Drive and AI provider
credentials configured securely. - HTTPS required for OAuth callbacks
and production cookies. - Domain and redirect URIs configured per
provider.

Include: - production build commands - migration/index initialization
strategy - health checks - logs and monitoring - backup and restore
guidance - queue monitoring - environment variable setup - rollback
procedure

Do not claim production readiness until security review, integration
tests and deployment checks are completed.
