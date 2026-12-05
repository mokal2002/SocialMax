export interface BentoFeature {
  id: string;
  title: string;
  description: string;
  span: string;
  tag: string;
}

export const BENTO_FEATURES: BentoFeature[] = [
  {
    id: "ai-studio",
    title: "AI Studio",
    description:
      "Generate brand-voice captions, hashtag sets, rewrites, translations, and CTAs directly inside your workflow.",
    span: "md:col-span-2 lg:col-span-6",
    tag: "Gemini & OpenAI",
  },
  {
    id: "composer",
    title: "Smart Composer",
    description:
      "Craft one base post and customize per-platform variants with live character-limit validation.",
    span: "md:col-span-2 lg:col-span-6",
    tag: "Per-Channel",
  },
  {
    id: "calendar",
    title: "Visual Calendar",
    description:
      "Drag and drop scheduled posts across days in Month, Week, or List view in your workspace timezone.",
    span: "md:col-span-1 lg:col-span-4",
    tag: "Drag & Drop",
  },
  {
    id: "inbox",
    title: "Unified Inbox",
    description:
      "Triage comments, mentions, and messages with capability-aware replies and follow-up handoffs.",
    span: "md:col-span-1 lg:col-span-4",
    tag: "Two-Panel",
  },
  {
    id: "analytics",
    title: "Verified Analytics",
    description:
      "Track impressions and engagements with source attribution and one-click CSV export.",
    span: "md:col-span-1 lg:col-span-4",
    tag: "CSV Export",
  },
  {
    id: "automations",
    title: "Safe Automations",
    description: "Recurring topic rules that default to human approval before anything goes live.",
    span: "md:col-span-1 lg:col-span-4",
    tag: "Approval-First",
  },
  {
    id: "approvals",
    title: "Role-Based Approvals",
    description:
      "Enforce Owner, Admin, Editor, and Viewer permissions on every draft, schedule, and publish action.",
    span: "md:col-span-1 lg:col-span-4",
    tag: "RBAC",
  },
  {
    id: "media",
    title: "Private Media Library",
    description:
      "Upload assets with magic-byte validation or archive directly to your connected Google Drive.",
    span: "md:col-span-1 lg:col-span-4",
    tag: "Google Drive",
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Connect your social channels",
    description:
      "Authorize Instagram, Facebook Pages, LinkedIn, or YouTube via OAuth 2.0. Tokens stay encrypted on the server.",
    badge: "OAuth 2.0 · AES-256-GCM",
  },
  {
    step: "02",
    title: "Draft & refine with AI",
    description:
      "Open the Composer AI Assistant to generate captions, hashtags, CTAs, and per-platform variants using your workspace brand voice.",
    badge: "Brand Voice Aware",
  },
  {
    step: "03",
    title: "Review & approve as a team",
    description:
      "Editors submit drafts for review while Owners and Admins approve or return posts with clear audit trails.",
    badge: "Approval Gates",
  },
  {
    step: "04",
    title: "Schedule & measure outcomes",
    description:
      "Queue posts on your Visual Calendar with durable background jobs and monitor performance snapshots.",
    badge: "BullMQ & Telemetry",
  },
] as const;
