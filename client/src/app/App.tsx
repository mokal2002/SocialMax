import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { Skeleton } from "../components/ui/skeleton";
import { Toaster } from "../components/ui/sonner";
import { TooltipProvider } from "../components/ui/tooltip";
import { SocialAccountsPage } from "../features/accounts/SocialAccountsPage";
import { AiStudioPage } from "../features/ai-studio/AiStudioPage";
import { AnalyticsPage } from "../features/analytics/AnalyticsPage";
import { AuthProvider } from "../features/auth/AuthContext";
import { AuthPage } from "../features/auth/AuthPage";
import { useAuth } from "../features/auth/useAuth";
import { AutomationsPage } from "../features/automations/AutomationsPage";
import { CalendarPage } from "../features/calendar/CalendarPage";
import { ComposerPage } from "../features/composer/ComposerPage";
import { OverviewPage } from "../features/dashboard/OverviewPage";
import { InboxPage } from "../features/inbox/InboxPage";
import { MediaLibraryPage } from "../features/media-library/MediaLibraryPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { fetchSystemHealth } from "../lib/api";

const MarketingPage = lazy(() => import("../features/marketing/MarketingPage"));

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
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background p-6 text-foreground">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
          SM
        </div>
        <Skeleton className="h-4 w-48" />
      </div>
    );
  }

  if (!user) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center bg-[#05030A] text-white/70">
            Loading...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<MarketingPage />} />
          <Route
            path="/login"
            element={<AuthPage health={healthQuery.data} initialMode="login" />}
          />
          <Route
            path="/register"
            element={<AuthPage health={healthQuery.data} initialMode="register" />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    );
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
        <Route path="/accounts" element={<SocialAccountsPage />} />
        <Route path="/composer" element={<ComposerPage />} />
        <Route path="/ai-studio" element={<AiStudioPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/media" element={<MediaLibraryPage />} />
        <Route path="/inbox" element={<InboxPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/automations" element={<AutomationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <BrowserRouter>
              <RoutedWorkspace />
              <Toaster />
            </BrowserRouter>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
