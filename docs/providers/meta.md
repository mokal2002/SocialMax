# Meta Provider Integration (Facebook Pages & Instagram Professional)

## Supported Account Types

- **Facebook Pages** (personal profiles are not supported for Graph API publishing).
- **Instagram Professional Accounts** (Business or Creator accounts linked to a Facebook Page).

## Official OAuth 2.0 Flow

- **Authorization URL:** `https://www.facebook.com/dialog/oauth`
- **Token Exchange Endpoint:** `https://graph.facebook.com/v22.0/oauth/access_token`
- **Long-Lived Token Exchange:** `grant_type=fb_exchange_token`
- **Account Discovery:** `GET https://graph.facebook.com/v22.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,name,profile_picture_url}`

## Required Scopes

- `pages_show_list`
- `pages_read_engagement`
- `pages_manage_posts` (Facebook Page publishing)
- `instagram_basic`
- `instagram_content_publish` (Instagram Professional publishing)

## App Review & Restrictions

- Development Mode restricts tokens to App Admins, Developers, and Testers.
- Production usage requires Meta App Review and **Advanced Access** for each permission.
- Instagram Content Publishing requires a publicly accessible media URL (`image_url` / `video_url`) or Meta resumable upload container.
