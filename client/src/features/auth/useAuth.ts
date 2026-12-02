import type { AuthSessionResponse, UserSummary, WorkspaceSummary } from "@socialmax/shared";
import { createContext, useContext } from "react";

export interface AuthContextValue {
  user: UserSummary | null;
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  isLoading: boolean;
  setActiveWorkspaceId: (workspaceId: string) => void;
  applySession: (session: AuthSessionResponse) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
