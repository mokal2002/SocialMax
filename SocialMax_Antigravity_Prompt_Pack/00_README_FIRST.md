# SocialMax --- Antigravity Prompt Pack

This pack is designed to guide Google Antigravity (or another AI coding
agent) through building **SocialMax**, an AI-powered social media
management SaaS using the MERN stack.

## How to use

1.  Create a new empty project folder named `SocialMax`.
2.  Open that folder in Antigravity.
3.  Give the agent `01_MASTER_BUILD_PROMPT.md` first.
4.  Ask it to read the remaining prompt files before implementation.
5.  Build one phase at a time using `02_IMPLEMENTATION_PHASES.md`.
6.  After each phase, run the app, inspect the result, test the
    acceptance criteria, and fix issues before moving on.

Do not ask the agent to generate the entire application in one enormous
response. It should create a working foundation, then implement each
module incrementally.

## Files

- `01_MASTER_BUILD_PROMPT.md` --- overall product requirements and
  non-negotiable rules.
- `02_IMPLEMENTATION_PHASES.md` --- phased build sequence and
  completion gates.
- `03_ARCHITECTURE_AND_DATA_MODEL.md` --- system design, MongoDB
  collections and API conventions.
- `04_UI_UX_DESIGN_PROMPT.md` --- visual design and page-by-page UI
  requirements.
- `05_AI_AND_MEDIA_PROMPT.md` --- AI text/image/video generation and
  media storage.
- `06_SOCIAL_INTEGRATIONS_PROMPT.md` --- OAuth and official social
  platform API integrations.
- `07_SECURITY_TESTING_DEPLOYMENT.md` --- security, tests, environment
  variables and deployment.
- `08_ANTIGRAVITY_WORKING_RULES.md` --- instructions for how the
  coding agent should work.

## Product decisions

- Product name: **SocialMax**.
- Stack: MongoDB, Express, React, Node.js.
- Media archive: Google Drive API.
- Media delivery: use a provider abstraction; Cloudinary or
  S3-compatible storage can be added where direct/public media URLs
  are needed.
- Background jobs: Redis + BullMQ.
- AI: provider abstraction supporting Gemini and/or OpenAI through
  server-side API keys.
- Initial release: polished dashboard, authentication, workspace,
  media library, AI text generation, post composer, calendar,
  publishing queue, and integration framework.
- Real publishing: only enabled for platforms and accounts with valid
  official API access and permissions. Provide a clearly labelled demo
  mode when credentials are absent.

Google Drive is not the application database. MongoDB stores users,
workspaces, account metadata, post records, job states and file
metadata. Never store large binary media files directly in MongoDB by
default.

## Critical instruction

The coding agent must inspect official, current platform documentation
before implementing API-specific behavior. Never invent endpoints, OAuth
scopes, permissions, publishing capabilities, quotas, or approval
status. If a platform feature is unavailable or unapproved, show it as
unavailable/configuration-required and explain why.
