export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How does SocialMax handle AI API keys and social OAuth tokens?",
    answer:
      "AI keys and social OAuth credentials are configured per workspace in Settings or on the server, encrypted at rest using AES-256-GCM, and never exposed to the browser.",
  },
  {
    question: "Can we require team approval before posts are published?",
    answer:
      "Yes. Editors can draft and submit posts for approval, while only Owners and Admins can approve, schedule, or publish. Automations also default to approval-required mode.",
  },
  {
    question: "How does multi-platform Composer validation work?",
    answer:
      "Each selected channel checks caption length limits and media requirements in real time, and lets you tailor platform-specific variants before scheduling.",
  },
  {
    question: "Where are uploaded media assets stored?",
    answer:
      "Media uploads are validated by file signature and stored privately per workspace, with optional Google Drive archive integration.",
  },
];
