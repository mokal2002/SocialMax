# SOCIALMAX --- SOCIAL PLATFORM INTEGRATIONS

Implement official API integrations only. Do not scrape platforms,
automate consumer website logins, store social passwords or bypass
access controls.

## Adapter architecture

Create one adapter per provider. Normalize common operations: -
authorization URL - OAuth callback/code exchange - token
refresh/revocation - account discovery - account metadata - capability
discovery - media requirements - publishing - analytics retrieval -
inbox/comment retrieval and reply where supported

Keep provider-specific logic inside its adapter. Do not assume all
providers support the same operations.

## Initial priority

1.  Meta: Facebook Pages and eligible Instagram professional accounts.
2.  LinkedIn.
3.  YouTube.
4.  X.
5.  TikTok.
6.  Pinterest and Threads where API access and product needs justify it.

Prioritize only integrations for which the developer has credentials and
the required approvals.

## OAuth requirements

- Use authorization code flow as required by provider.
- Generate and validate `state`; use PKCE where required/supported.
- Validate redirect URI.
- Exchange code on backend.
- Encrypt tokens at rest using a managed secret or encryption key.
- Never return access or refresh tokens to frontend.
- Store granted scopes and expiry.
- Refresh safely and handle revoked/expired tokens.
- Support disconnect and credential deletion.
- Record audit events.

## Capability registry

For every account, maintain a capability map such as: - text
publishing - image publishing - video publishing - carousel publishing -
scheduled publishing - analytics - comments - messages - replies

Capability must be based on verified provider documentation, account
type, granted permissions and app approval. The UI should disable
unavailable actions and explain the reason.

## Publishing behavior

Before publishing: - validate account connection - validate granted
permissions - validate media format/size/duration - validate caption and
platform constraints - verify media can be delivered to provider -
ensure post has not already been published

After publishing: - store actual provider response - store provider post
ID - record published timestamp - update each platform variant
independently

If Instagram succeeds and LinkedIn fails, show partial success. Never
mark the entire post as published unless all selected destinations
succeeded.

## Demo mode

When credentials are missing: - allow users to explore the UI with
sample accounts - label all sample data as DEMO - simulate API responses
only in demo mode - never mix demo accounts with live accounts - never
show a demo success as a real publish - make demo mode easy to disable

## Documentation requirement

Before implementing each provider, inspect current official developer
documentation. Record exact endpoints, OAuth scopes, permission review
requirements, media rules, quotas and supported capabilities in
`docs/providers/<provider>.md`.

If a feature cannot be verified, leave it unimplemented and mark it as
requiring verification. Do not guess API details.
