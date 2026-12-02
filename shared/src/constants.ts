export const WORKSPACE_ROLES = ["owner", "admin", "editor", "viewer"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const POST_STATUSES = [
  "draft",
  "awaiting_approval",
  "approved",
  "scheduled",
  "processing",
  "published",
  "partially_published",
  "failed",
  "cancelled",
] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const SOCIAL_PROVIDERS = [
  "instagram",
  "facebook_page",
  "linkedin",
  "youtube",
  "x",
  "tiktok",
  "pinterest",
  "threads",
] as const;
export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];

export const STORAGE_PROVIDERS = ["google_drive", "cloudinary", "s3", "local_demo"] as const;
export type StorageProviderType = (typeof STORAGE_PROVIDERS)[number];

export const NAVIGATION_ITEMS = [
  { id: "overview", label: "Overview", path: "/" },
  { id: "accounts", label: "Social Accounts", path: "/accounts" },
  { id: "composer", label: "Create Post", path: "/composer" },
  { id: "ai-studio", label: "AI Studio", path: "/ai-studio" },
  { id: "calendar", label: "Content Calendar", path: "/calendar" },
  { id: "media", label: "Media Library", path: "/media" },
  { id: "inbox", label: "Unified Inbox", path: "/inbox" },
  { id: "analytics", label: "Analytics", path: "/analytics" },
  { id: "automations", label: "Automations", path: "/automations" },
  { id: "settings", label: "Settings", path: "/settings" },
] as const;
