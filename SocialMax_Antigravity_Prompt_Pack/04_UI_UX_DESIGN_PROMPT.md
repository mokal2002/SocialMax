# SOCIALMAX --- UI/UX DESIGN PROMPT

Design SocialMax as a polished, premium social media SaaS. Prioritize
clarity, speed and usability. Avoid a generic template appearance.

## Visual direction

- Product name: SocialMax.
- Modern productivity SaaS.
- Desktop-first, fully responsive.
- Deep navy or charcoal sidebar.
- Light neutral workspace background.
- Restrained violet/indigo accent with subtle gradients only for AI
  areas.
- Clear typography, generous whitespace, subtle borders and consistent
  radii.
- Accessible contrast and visible keyboard focus.
- Optional dark mode.
- Use Lucide icons consistently.
- Avoid excessive glassmorphism, giant gradients and unnecessary
  animation.

## Global layout

Sidebar: - SocialMax logo/wordmark - Overview - Social Accounts - Create
Post - AI Studio - Content Calendar - Media Library - Unified Inbox -
Analytics - Automations - Settings

Top bar: - Workspace selector - Search - Help - Notifications - User
avatar/menu

## Required screens

### 1. Overview

Show: - connected accounts count - scheduled posts - published posts -
failed posts - engagement summary where real data exists - upcoming
posts - recent activity - quick action: Create Post - AI content
suggestion panel

Do not show fabricated analytics in live mode. Demo data must have a
Demo label.

### 2. Social Accounts

- platform cards
- connect/disconnect
- connection state
- account identity and type
- permissions/capabilities summary
- reconnect action
- setup guide for missing API configuration

### 3. Create Post

- caption editor
- media attachment and picker
- platform selector
- separate platform variants
- preview for each platform
- save draft
- request approval
- schedule
- publish now

Show validation messages per platform and never imply unsupported
formats are publishable.

### 4. AI Studio

Tabs: - Caption - Hashtags - Ideas - Repurpose - Image - Video

Inputs: - topic/brief - platform - tone - language - audience - brand
voice - length - optional reference text

Results should be editable. Add copy, regenerate, save as draft and add
to composer actions.

### 5. Content Calendar

- month/week/list views
- platform filters
- status filters
- drag/drop reschedule
- approval indicators
- timezone display
- create post from date selection

### 6. Media Library

- grid/list toggle
- upload
- Google Drive connection status
- folders
- search and filters
- image/video previews
- source labels: uploaded / AI generated
- file metadata
- select media for composer
- confirm before deletion

### 7. Unified Inbox

- provider filter
- account filter
- message/comment list
- conversation detail
- reply only when supported by API
- unsupported capability notice
- unread/resolved states

### 8. Analytics

- date range
- account comparison
- follower growth
- reach/impressions/engagement where available
- best-performing content
- export report
- data freshness and source labels

### 9. Automations

- create workflow
- trigger and schedule
- content topic and brand voice
- AI generation toggles
- media generation toggle
- approval required toggle (default ON)
- auto-publish toggle (default OFF)
- timezone and quiet hours
- pause/resume
- run history

### 10. Settings

- profile
- workspace
- members and roles
- brand voice
- integrations
- AI provider configuration status
- Google Drive settings
- notification preferences
- security and data controls

## UX behavior

Every interactive control must work. Provide: - loading skeletons -
empty states with useful next actions - error states with retry -
success feedback - confirmation dialogs for destructive actions -
accessible forms - responsive mobile navigation

Use reusable components and consistent design tokens. Build realistic
but clearly labelled demo states until real APIs are connected.
