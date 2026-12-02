# YouTube Provider Integration

## Supported Account Types

- **YouTube Channels** authenticated via Google OAuth 2.0.

## Official OAuth 2.0 Flow

- **Authorization URL:** `https://accounts.google.com/o/oauth2/v2/auth` (`access_type=offline`, `prompt=consent`)
- **Token Endpoint:** `https://oauth2.googleapis.com/token`
- **Revocation Endpoint:** `https://oauth2.googleapis.com/revoke`
- **Channel Discovery:** `GET https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true`

## Required Scopes

- `https://www.googleapis.com/auth/youtube.readonly` (channel metadata)
- `https://www.googleapis.com/auth/youtube.upload` (video & Shorts upload via `videos.insert`)

## App Review & Quota Notes

- Unverified OAuth apps uploading videos via `youtube.upload` are restricted to **private** visibility by Google until the app passes YouTube API Services audit.
- Default YouTube Data API v3 quota is 10,000 units/day (`videos.insert` costs 1,600 units).
