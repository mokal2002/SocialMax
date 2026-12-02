import type { AuthSessionResponse } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { ApiClientError, fetchCurrentSession, logoutAccount, setCsrfToken } from "../../lib/api";
import { AuthContext } from "./useAuth";

const ACTIVE_WORKSPACE_KEY = "socialmax-active-workspace";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(() =>
    typeof window !== "undefined" ? window.localStorage.getItem(ACTIVE_WORKSPACE_KEY) : null,
  );

  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: async () => {
      try {
        return await fetchCurrentSession();
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          setCsrfToken(null);
          return null;
        }
        throw err;
      }
    },
    retry: false,
  });

  const session = sessionQuery.data ?? null;
  const workspaces = useMemo(() => session?.workspaces ?? [], [session]);

  const activeWorkspace = useMemo(() => {
    if (workspaces.length === 0) return null;
    if (selectedWorkspaceId) {
      const found = workspaces.find((w) => w.id === selectedWorkspaceId);
      if (found) return found;
    }
    return workspaces[0] ?? null;
  }, [workspaces, selectedWorkspaceId]);

  const setActiveWorkspaceId = (workspaceId: string) => {
    setSelectedWorkspaceId(workspaceId);
    window.localStorage.setItem(ACTIVE_WORKSPACE_KEY, workspaceId);
  };

  const applySession = (nextSession: AuthSessionResponse) => {
    setCsrfToken(nextSession.csrfToken);
    queryClient.setQueryData(["auth-session"], nextSession);
    if (nextSession.workspaces[0]) {
      setActiveWorkspaceId(nextSession.workspaces[0].id);
    }
  };

  const refreshSession = async () => {
    await queryClient.invalidateQueries({ queryKey: ["auth-session"] });
  };

  const logout = async () => {
    await logoutAccount();
    queryClient.setQueryData(["auth-session"], null);
    window.localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
    setSelectedWorkspaceId(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        workspaces,
        activeWorkspace,
        isLoading: sessionQuery.isLoading,
        setActiveWorkspaceId,
        applySession,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
