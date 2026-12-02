# LinkedIn Provider Integration

## Supported Account Types

- **LinkedIn Member Profiles** (`openid`, `profile`, `w_member_social`)
- **LinkedIn Organization Pages** (requires Marketing Developer / Community Management API approval — marked unavailable unless granted)

## Official OAuth 2.0 Flow

- **Authorization URL:** `https://www.linkedin.com/oauth/v2/authorization`
- **Token Endpoint:** `https://www.linkedin.com/oauth/v2/accessToken`
- **User Info Endpoint:** `https://api.linkedin.com/v2/userinfo`

## Required Scopes

- `openid`
- `profile`
- `email` (optional)
- `w_member_social` (member post creation)

## App Review & Restrictions

- Standard **Share on LinkedIn** product grants `w_member_social` for member posts.
- Organization analytics, comment replies, and company page posting require separate LinkedIn partner/product approval (`w_organization_social`, `r_organization_social`).
