export interface PlatformCatalogItem {
  id: string;
  name: string;
  accountTypes: string;
  status: "setup_required" | "optional";
  capabilities: string[];
  requiredEnv: string[];
  notes: string;
}

export const SOCIAL_PLATFORM_CATALOG: PlatformCatalogItem[] = [
  {
    id: "instagram",
    name: "Instagram",
    accountTypes: "Business & Creator Professional Accounts",
    status: "setup_required",
    capabilities: ["Image & Reel Publishing", "Carousel Publishing", "Insights", "Comments"],
    requiredEnv: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
    notes: "Requires Meta App Review and a linked Facebook Page for Content Publishing API.",
  },
  {
    id: "facebook_page",
    name: "Facebook Pages",
    accountTypes: "Facebook Pages (not personal profiles)",
    status: "setup_required",
    capabilities: ["Text, Image & Video Publishing", "Page Insights", "Comments & Messages"],
    requiredEnv: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
    notes: "Requires pages_manage_posts and pages_read_engagement permissions.",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    accountTypes: "Member Profiles & Organization Pages",
    status: "setup_required",
    capabilities: ["Text, Image & Video Posts", "Organization Analytics"],
    requiredEnv: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_REDIRECT_URI"],
    notes:
      "Community Management API requires LinkedIn partner approval for org analytics/comments.",
  },
  {
    id: "youtube",
    name: "YouTube",
    accountTypes: "YouTube Channels via Google OAuth",
    status: "setup_required",
    capabilities: ["Video & Shorts Upload", "Channel Analytics", "Comment Threads"],
    requiredEnv: [
      "GOOGLE_YOUTUBE_CLIENT_ID",
      "GOOGLE_YOUTUBE_CLIENT_SECRET",
      "YOUTUBE_REDIRECT_URI",
    ],
    notes: "Video uploads require verified OAuth consent screen to avoid private-only restriction.",
  },
  {
    id: "x",
    name: "X (Twitter)",
    accountTypes: "X Accounts (OAuth 2.0 PKCE)",
    status: "setup_required",
    capabilities: ["Text & Media Posts", "Basic Metrics (Tier-dependent)"],
    requiredEnv: ["X_CLIENT_ID", "X_CLIENT_SECRET"],
    notes: "API tier limits apply to monthly post volume and analytics endpoints.",
  },
  {
    id: "tiktok",
    name: "TikTok",
    accountTypes: "TikTok Creator & Business Accounts",
    status: "setup_required",
    capabilities: ["Video Draft/Direct Post", "Basic Video Metrics"],
    requiredEnv: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
    notes: "Direct posting requires TikTok Content Posting API audit approval.",
  },
  {
    id: "pinterest",
    name: "Pinterest",
    accountTypes: "Pinterest Business Accounts",
    status: "optional",
    capabilities: ["Pin Publishing", "Board Selection", "Pin Analytics"],
    requiredEnv: ["PINTEREST_APP_ID", "PINTEREST_APP_SECRET"],
    notes: "Requires Standard Access approval for production Pin creation.",
  },
  {
    id: "threads",
    name: "Threads",
    accountTypes: "Threads Professional / Public Profiles",
    status: "optional",
    capabilities: ["Text, Image & Video Threads", "Replies"],
    requiredEnv: ["META_APP_ID", "META_APP_SECRET"],
    notes: "Uses Meta Threads API; optional phase-8+ adapter.",
  },
];

export const DEMO_UPCOMING_POSTS = [
  {
    id: "demo-post-1",
    title: "Q4 Product Launch Teaser",
    platforms: ["Instagram", "LinkedIn"],
    scheduledFor: "Tomorrow, 10:00 AM UTC",
    status: "scheduled" as const,
  },
  {
    id: "demo-post-2",
    title: "Behind-the-Scenes Engineering Reel",
    platforms: ["YouTube", "TikTok"],
    scheduledFor: "Thu, 2:30 PM UTC",
    status: "awaiting_approval" as const,
  },
  {
    id: "demo-post-3",
    title: "Weekly Creator Workflow Tips",
    platforms: ["X", "Facebook Pages"],
    scheduledFor: "Fri, 4:00 PM UTC",
    status: "draft" as const,
  },
];

export const DEMO_ANALYTICS_SERIES = [
  { date: "Mon", impressions: 1240, engagements: 142 },
  { date: "Tue", impressions: 1890, engagements: 215 },
  { date: "Wed", impressions: 1620, engagements: 194 },
  { date: "Thu", impressions: 2450, engagements: 318 },
  { date: "Fri", impressions: 2810, engagements: 365 },
  { date: "Sat", impressions: 2190, engagements: 274 },
  { date: "Sun", impressions: 2640, engagements: 341 },
];

export const DEMO_MEDIA_ITEMS = [
  {
    id: "demo-media-1",
    name: "product-hero-square.png",
    type: "image/png",
    size: "1.4 MB",
    source: "ai_generated" as const,
    folder: "AI-Generated",
  },
  {
    id: "demo-media-2",
    name: "founder-walkthrough-1080p.mp4",
    type: "video/mp4",
    size: "18.2 MB",
    source: "upload" as const,
    folder: "Videos",
  },
  {
    id: "demo-media-3",
    name: "carousel-slide-01.jpg",
    type: "image/jpeg",
    size: "820 KB",
    source: "upload" as const,
    folder: "Images",
  },
];

export const DEMO_INBOX_ITEMS = [
  {
    id: "demo-msg-1",
    platform: "Instagram",
    author: "@maya.designs",
    type: "Comment",
    preview: "Love the clean workspace layout! Will this support scheduled carousels?",
    time: "18m ago",
    unread: true,
    replySupported: true,
  },
  {
    id: "demo-msg-2",
    platform: "LinkedIn",
    author: "David Chen",
    type: "Comment",
    preview: "Great breakdown of multi-tenant approval workflows.",
    time: "2h ago",
    unread: false,
    replySupported: false,
  },
];
