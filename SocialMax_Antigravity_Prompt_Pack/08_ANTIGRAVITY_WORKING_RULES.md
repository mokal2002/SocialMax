# ANTIGRAVITY WORKING RULES --- SOCIALMAX

Follow these rules throughout development.

## Work style

1.  Read all prompt-pack files before implementation.
2.  Inspect the repository before creating or changing files.
3.  Create a plan and keep `PROGRESS.md` current.
4.  Work in small phases with a running application after each phase.
5.  Do not generate the entire app in one shot.
6.  Prefer maintainable, readable code over clever shortcuts.
7.  Use TypeScript and clear module boundaries.
8.  Reuse components and services; avoid duplicate logic.
9.  Do not install unnecessary dependencies.
10. Explain important architectural decisions briefly.

## Truthfulness

- Never claim an integration works without testing it.
- Never claim a post was published without a successful provider
  response.
- Never fabricate analytics, inbox messages, connected accounts or AI
  outputs in live mode.
- Clearly label mock/demo data.
- Never invent API endpoints, scopes or permissions.
- If documentation or credentials are missing, create a safe
  adapter/configuration placeholder and record the blocker.

## UI quality

- No dead buttons.
- No links to `#` as fake functionality.
- Every form has validation and feedback.
- Every data view has loading, empty and error states.
- Confirm destructive actions.
- Keep the interface responsive and accessible.
- Use consistent design tokens and iconography.

## Code quality

- Avoid giant components and giant route files.
- Keep controllers thin; put business logic in services.
- Centralize API errors.
- Validate request bodies and query parameters.
- Enforce workspace authorization server-side.
- Avoid `any` unless justified.
- Do not hardcode secrets or production URLs.
- Add tests for security-sensitive behavior.

## Before marking a phase complete

Run: - formatting - lint - type check - unit/integration tests -
production build

Then manually verify the relevant user journey. Update `PROGRESS.md`
with: - completed features - files/modules created - commands run - test
results - known limitations - required credentials - next task

## Start instruction

Begin by inspecting the repository and reading every file in this prompt
pack. Then propose the implementation plan and folder structure.
Implement Phase 0 and Phase 1 only. Stop and report results before
continuing to Phase 2.
