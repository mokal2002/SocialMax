import {
  AuthSessionResponseSchema,
  HealthResponseSchema,
  WorkspaceMemberSummarySchema,
  WorkspaceSummarySchema,
  type AuthSessionResponse,
  type CreateWorkspaceInput,
  type HealthResponse,
  type InviteMemberInput,
  type LoginInput,
  type RegisterInput,
  type UpdateMemberRoleInput,
  type UpdateWorkspaceInput,
  type WorkspaceMemberSummary,
  type WorkspaceSummary,
} from "@socialmax/shared";
import { z } from "zod";

let csrfTokenStore: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfTokenStore = token;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const isMutating =
    method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";

  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(isMutating && csrfTokenStore ? { "X-CSRF-Token": csrfTokenStore } : {}),
      ...init?.headers,
    },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const code = payload?.error?.code ?? "HTTP_ERROR";
    const message = payload?.error?.message ?? `Request failed with status ${response.status}`;
    throw new ApiClientError(response.status, code, message);
  }

  return payload as T;
}

export async function fetchSystemHealth(): Promise<HealthResponse> {
  const data = await fetchJson<unknown>("/api/v1/health");
  return HealthResponseSchema.parse(data);
}

export async function fetchCurrentSession(): Promise<AuthSessionResponse> {
  const data = await fetchJson<unknown>("/api/v1/auth/me");
  const parsed = AuthSessionResponseSchema.parse(data);
  setCsrfToken(parsed.csrfToken);
  return parsed;
}

export async function registerAccount(input: RegisterInput): Promise<AuthSessionResponse> {
  const data = await fetchJson<unknown>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
  const parsed = AuthSessionResponseSchema.parse(data);
  setCsrfToken(parsed.csrfToken);
  return parsed;
}

export async function loginAccount(input: LoginInput): Promise<AuthSessionResponse> {
  const data = await fetchJson<unknown>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  const parsed = AuthSessionResponseSchema.parse(data);
  setCsrfToken(parsed.csrfToken);
  return parsed;
}

export async function logoutAccount(): Promise<void> {
  await fetchJson("/api/v1/auth/logout", { method: "POST" });
  setCsrfToken(null);
}

export async function createWorkspaceApi(input: CreateWorkspaceInput): Promise<WorkspaceSummary> {
  const data = await fetchJson<{ workspace: unknown }>("/api/v1/workspaces", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return WorkspaceSummarySchema.parse(data.workspace);
}

export async function updateWorkspaceApi(
  workspaceId: string,
  input: UpdateWorkspaceInput,
): Promise<WorkspaceSummary> {
  const data = await fetchJson<{ workspace: unknown }>(`/api/v1/workspaces/${workspaceId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return WorkspaceSummarySchema.parse(data.workspace);
}

export async function fetchWorkspaceMembers(
  workspaceId: string,
): Promise<WorkspaceMemberSummary[]> {
  const data = await fetchJson<{ members: unknown }>(`/api/v1/workspaces/${workspaceId}/members`);
  return z.array(WorkspaceMemberSummarySchema).parse(data.members);
}

export async function inviteWorkspaceMemberApi(
  workspaceId: string,
  input: InviteMemberInput,
): Promise<WorkspaceMemberSummary> {
  const data = await fetchJson<{ member: unknown }>(`/api/v1/workspaces/${workspaceId}/members`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return WorkspaceMemberSummarySchema.parse(data.member);
}

export async function updateWorkspaceMemberRoleApi(
  workspaceId: string,
  memberId: string,
  input: UpdateMemberRoleInput,
): Promise<WorkspaceMemberSummary> {
  const data = await fetchJson<{ member: unknown }>(
    `/api/v1/workspaces/${workspaceId}/members/${memberId}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
  return WorkspaceMemberSummarySchema.parse(data.member);
}

export async function removeWorkspaceMemberApi(
  workspaceId: string,
  memberId: string,
): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/members/${memberId}`, {
    method: "DELETE",
  });
}

export interface AuditLogItem {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string;
  actorUserId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export async function fetchWorkspaceAuditLogs(workspaceId: string): Promise<AuditLogItem[]> {
  const data = await fetchJson<{ logs: AuditLogItem[] }>(
    `/api/v1/workspaces/${workspaceId}/audit-logs`,
  );
  return data.logs;
}
