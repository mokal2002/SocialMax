import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { AuthProvider } from "../features/auth/AuthContext";
import { useAuth } from "../features/auth/useAuth";
import { AuthPage } from "../features/auth/AuthPage";
import { OverviewPage } from "../features/dashboard/OverviewPage";
import { ModulePreviewPage } from "../features/placeholders/ModulePreviewPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { fetchSystemHealth } from "../lib/api";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RoutedWorkspace() {
  const { user, isLoading: authLoading } = useAuth();
  const healthQuery = useQuery({
    queryKey: ["system-health"],
    queryFn: fetchSystemHealth,
  });

  const errorMessage = healthQuery.error instanceof Error ? healthQuery.error.message : undefined;

  if (authLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950 text-sm text-slate-300">
        Loading SocialMax workspace...
      </div>
    );
  }

  if (!user) {
    return <AuthPage health={healthQuery.data} />;
  }

  return (
    <AppShell health={healthQuery.data}>
      <Routes>
        <Route
          path="/"
          element={
            <OverviewPage
              health={healthQuery.data}
              isLoading={healthQuery.isLoading || healthQuery.isFetching}
              isError={healthQuery.isError}
              errorMessage={errorMessage}
              onRetry={() => void healthQuery.refetch()}
            />
          }
        />
        <Route
          path="/accounts"
          element={
            <ModulePreviewPage
              title="Social Accounts"
              phase="Phase 8"
              summary="Official OAuth connections, per-account capability registry, and setup checklists."
              plannedCapabilities={[
                "Adapter-based OAuth 2.0 + PKCE flows for Meta, LinkedIn, YouTube, X, TikTok, Pinterest",
                "Encrypted server-side token storage and refresh/revocation tracking",
                "Capability matrix per account type (never assuming identical platform support)",
                "Clearly labelled Demo Mode when app credentials or platform reviews are absent",
              ]}
              requiredCredentials={[
                "META_APP_ID",
                "META_APP_SECRET",
                "LINKEDIN_CLIENT_ID",
                "GOOGLE_YOUTUBE_CLIENT_ID",
              ]}
            />
          }
        />
        <Route
          path="/composer"
          element={
            <ModulePreviewPage
              title="Create Post"
              phase="Phase 7 & 9"
              summary="Multi-platform post composer with separate platform variants, capability validation, and approval workflow."
              plannedCapabilities={[
                "Shared base draft with independent per-platform captions, hashtags, and media variants",
                "Platform capability & format validation before scheduling or publishing",
                "Explicit lifecycle states from draft -> awaiting_approval -> scheduled -> published/partially_published",
                "Idempotent BullMQ publishing with exponential backoff for transient errors",
              ]}
            />
          }
        />
        <Route
          path="/ai-studio"
          element={
            <ModulePreviewPage
              title="AI Studio"
              phase="Phase 5 & 6"
              summary="Provider-agnostic AI text, image, and asynchronous video generation with brand voice guardrails."
              plannedCapabilities={[
                "Captions, hashtags, ideas, rewrite/shorten/expand/translate, and platform repurposing",
                "Editable AI-generated drafts with explicit AI-generated labels and no fabricated claims",
                "Asynchronous image and video job queue via worker process with cost/quota safeguards",
              ]}
              requiredCredentials={["GEMINI_API_KEY", "OPENAI_API_KEY"]}
            />
          }
        />
        <Route
          path="/calendar"
          element={
            <ModulePreviewPage
              title="Content Calendar"
              phase="Phase 10"
              summary="Month, week, and list views with workspace timezone display and drag-and-drop rescheduling."
              plannedCapabilities={[
                "UTC persistence rendered accurately in the workspace's configured timezone",
                "Platform, account, and approval-status filters",
                "Drag-and-drop rescheduling synchronized with BullMQ delayed jobs",
              ]}
            />
          }
        />
        <Route
          path="/media"
          element={
            <ModulePreviewPage
              title="Media Library"
              phase="Phase 4"
              summary="Workspace media archive backed by Google Drive API with optional CDN delivery adapters."
              plannedCapabilities={[
                "Private Google Drive OAuth archive storing file IDs and metadata in MongoDB",
                "Resumable uploads, MIME/size verification, folder structure, and search",
                "Optional Cloudinary/S3 delivery adapter for platforms requiring public media URLs",
              ]}
              requiredCredentials={[
                "GOOGLE_CLIENT_ID",
                "GOOGLE_CLIENT_SECRET",
                "CLOUDINARY_CLOUD_NAME",
              ]}
            />
          }
        />
        <Route
          path="/inbox"
          element={
            <ModulePreviewPage
              title="Unified Inbox"
              phase="Phase 11"
              summary="Comments, mentions, and messages where officially supported by connected provider scopes."
              plannedCapabilities={[
                "Provider and account filters with unread/resolved states",
                "Reply actions strictly gated by verified platform API capabilities",
                "Explicit capability notices where a platform restricts inbox/DM access",
              ]}
            />
          }
        />
        <Route
          path="/analytics"
          element={
            <ModulePreviewPage
              title="Analytics"
              phase="Phase 11"
              summary="Account comparison, post performance snapshots, and CSV export grounded in real provider data."
              plannedCapabilities={[
                "Date-range filtering and Recharts visualizations backed by AnalyticsSnapshot records",
                "Data freshness timestamps and source attribution on every chart",
                "Zero fabricated metrics in live mode; explicit Demo badges for sample previews",
              ]}
            />
          }
        />
        <Route
          path="/automations"
          element={
            <ModulePreviewPage
              title="Automations"
              phase="Phase 12"
              summary="Recurring content workflows with mandatory human approval defaults and quiet hours."
              plannedCapabilities={[
                "Scheduled AI draft generation with approval-required ON by default",
                "Owner/Admin-gated auto-publish toggle and workspace quiet hours",
                "Auditable AutomationRun logs, pause/resume controls, and failure alerts",
              ]}
            />
          }
        />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <RoutedWorkspace />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
