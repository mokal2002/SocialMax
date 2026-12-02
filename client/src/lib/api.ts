import {
  AiJobSummarySchema,
  AiProviderStatusSchema,
  AuthSessionResponseSchema,
  AutomationRunSummarySchema,
  AutomationSummarySchema,
  DriveConnectionStatusSchema,
  HealthResponseSchema,
  MediaAssetSummarySchema,
  NotificationSummarySchema,
  PostSummarySchema,
  ProviderSetupStatusSchema,
  PublishJobSummarySchema,
  SocialAccountSummarySchema,
  WorkspaceMemberSummarySchema,
  WorkspaceSummarySchema,
  type AiJobSummary,
  type AiProviderStatus,
  type AuthSessionResponse,
  type AutomationRunSummary,
  type AutomationSummary,
  type CreateAutomationInput,
  type CreatePostInput,
  type CreateWorkspaceInput,
  type DriveConnectionStatus,
  type GenerateAiImageInput,
  type GenerateAiTextInput,
  type GenerateAiVideoInput,
  type HealthResponse,
  type InviteMemberInput,
  type UpdateWorkspaceIntegrationsConfigInput,
  type WorkspaceIntegrationsConfigSummary,
  type LoginInput,
  type MediaAssetSummary,
  type NotificationSummary,
  type PostSummary,
  type ProviderSetupStatus,
  type PublishJobSummary,
  type RegisterInput,
  type SocialAccountSummary,
  type UpdateMemberRoleInput,
  type UpdatePostInput,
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

export async function fetchWorkspaceMedia(
  workspaceId: string,
  params?: { q?: string; mimeType?: string },
): Promise<MediaAssetSummary[]> {
  const search = new URLSearchParams();
  if (params?.q) search.set("q", params.q);
  if (params?.mimeType) search.set("mimeType", params.mimeType);
  const qs = search.toString();
  const data = await fetchJson<{ assets: unknown }>(
    `/api/v1/workspaces/${workspaceId}/media${qs ? `?${qs}` : ""}`,
  );
  return z.array(MediaAssetSummarySchema).parse(data.assets);
}

export async function uploadWorkspaceMediaApi(
  workspaceId: string,
  file: File,
): Promise<MediaAssetSummary> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`/api/v1/workspaces/${workspaceId}/media/upload`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(csrfTokenStore ? { "X-CSRF-Token": csrfTokenStore } : {}),
    },
    body: formData,
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      payload?.error?.code ?? "UPLOAD_FAILED",
      payload?.error?.message ?? "Failed to upload media.",
    );
  }
  return MediaAssetSummarySchema.parse(payload.asset);
}

export async function deleteWorkspaceMediaApi(workspaceId: string, mediaId: string): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/media/${mediaId}`, {
    method: "DELETE",
  });
}

export async function fetchDriveStatus(workspaceId: string): Promise<DriveConnectionStatus> {
  const data = await fetchJson<{ drive: unknown }>(
    `/api/v1/workspaces/${workspaceId}/media/drive/status`,
  );
  return DriveConnectionStatusSchema.parse(data.drive);
}

export async function createDriveConnectUrlApi(workspaceId: string): Promise<string> {
  const data = await fetchJson<{ authUrl: string }>(
    `/api/v1/workspaces/${workspaceId}/media/drive/connect-url`,
    { method: "POST" },
  );
  return data.authUrl;
}

export async function disconnectDriveApi(workspaceId: string): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/media/drive/disconnect`, {
    method: "POST",
  });
}

export async function fetchAiStatus(workspaceId: string): Promise<AiProviderStatus> {
  const data = await fetchJson<{ status: unknown }>(`/api/v1/workspaces/${workspaceId}/ai/status`);
  return AiProviderStatusSchema.parse(data.status);
}

export async function fetchAiHistory(workspaceId: string): Promise<AiJobSummary[]> {
  const data = await fetchJson<{ jobs: unknown }>(`/api/v1/workspaces/${workspaceId}/ai/history`);
  return z.array(AiJobSummarySchema).parse(data.jobs);
}

export async function generateAiTextApi(
  workspaceId: string,
  input: GenerateAiTextInput,
): Promise<AiJobSummary> {
  const data = await fetchJson<{ job: unknown }>(
    `/api/v1/workspaces/${workspaceId}/ai/generate-text`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return AiJobSummarySchema.parse(data.job);
}

export async function generateAiImageApi(
  workspaceId: string,
  input: GenerateAiImageInput,
): Promise<{ job: AiJobSummary; asset: MediaAssetSummary }> {
  const data = await fetchJson<{ job: unknown; asset: unknown }>(
    `/api/v1/workspaces/${workspaceId}/ai/generate-image`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return {
    job: AiJobSummarySchema.parse(data.job),
    asset: MediaAssetSummarySchema.parse(data.asset),
  };
}

export async function generateAiVideoApi(
  workspaceId: string,
  input: GenerateAiVideoInput,
): Promise<AiJobSummary> {
  const data = await fetchJson<{ job: unknown }>(
    `/api/v1/workspaces/${workspaceId}/ai/generate-video`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return AiJobSummarySchema.parse(data.job);
}

export async function cancelAiJobApi(workspaceId: string, jobId: string): Promise<AiJobSummary> {
  const data = await fetchJson<{ job: unknown }>(
    `/api/v1/workspaces/${workspaceId}/ai/jobs/${jobId}/cancel`,
    { method: "POST" },
  );
  return AiJobSummarySchema.parse(data.job);
}

export async function fetchWorkspacePosts(
  workspaceId: string,
  status?: string,
): Promise<PostSummary[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await fetchJson<{ posts: unknown }>(`/api/v1/workspaces/${workspaceId}/posts${qs}`);
  return z.array(PostSummarySchema).parse(data.posts);
}

export async function createPostApi(
  workspaceId: string,
  input: CreatePostInput,
): Promise<PostSummary> {
  const data = await fetchJson<{ post: unknown }>(`/api/v1/workspaces/${workspaceId}/posts`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return PostSummarySchema.parse(data.post);
}

export async function updatePostApi(
  workspaceId: string,
  postId: string,
  input: UpdatePostInput,
): Promise<PostSummary> {
  const data = await fetchJson<{ post: unknown }>(
    `/api/v1/workspaces/${workspaceId}/posts/${postId}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
  return PostSummarySchema.parse(data.post);
}

export async function submitPostApprovalApi(
  workspaceId: string,
  postId: string,
): Promise<PostSummary> {
  const data = await fetchJson<{ post: unknown }>(
    `/api/v1/workspaces/${workspaceId}/posts/${postId}/submit-approval`,
    { method: "POST" },
  );
  return PostSummarySchema.parse(data.post);
}

export async function approvePostApi(workspaceId: string, postId: string): Promise<PostSummary> {
  const data = await fetchJson<{ post: unknown }>(
    `/api/v1/workspaces/${workspaceId}/posts/${postId}/approve`,
    { method: "POST" },
  );
  return PostSummarySchema.parse(data.post);
}

export async function rejectPostApi(
  workspaceId: string,
  postId: string,
  notes?: string,
): Promise<PostSummary> {
  const data = await fetchJson<{ post: unknown }>(
    `/api/v1/workspaces/${workspaceId}/posts/${postId}/reject`,
    {
      method: "POST",
      body: JSON.stringify({ notes }),
    },
  );
  return PostSummarySchema.parse(data.post);
}

export async function deletePostApi(workspaceId: string, postId: string): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/posts/${postId}`, { method: "DELETE" });
}

export async function fetchWorkspaceSocialAccounts(workspaceId: string): Promise<{
  accounts: SocialAccountSummary[];
  providers: ProviderSetupStatus[];
}> {
  const data = await fetchJson<{ accounts: unknown; providers: unknown }>(
    `/api/v1/workspaces/${workspaceId}/social-accounts`,
  );
  return {
    accounts: z.array(SocialAccountSummarySchema).parse(data.accounts),
    providers: z.array(ProviderSetupStatusSchema).parse(data.providers),
  };
}

export async function createSocialConnectUrlApi(
  workspaceId: string,
  provider: string,
): Promise<string> {
  const data = await fetchJson<{ authUrl: string }>(
    `/api/v1/workspaces/${workspaceId}/social-accounts/${provider}/connect-url`,
    { method: "POST" },
  );
  return data.authUrl;
}

export async function disconnectSocialAccountApi(
  workspaceId: string,
  accountId: string,
): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/social-accounts/${accountId}`, {
    method: "DELETE",
  });
}

export async function schedulePostApi(
  workspaceId: string,
  postId: string,
  scheduledAt: string,
): Promise<{ post: PostSummary; jobs: PublishJobSummary[] }> {
  const data = await fetchJson<{ post: unknown; jobs: unknown }>(
    `/api/v1/workspaces/${workspaceId}/posts/${postId}/schedule`,
    {
      method: "POST",
      body: JSON.stringify({ scheduledAt }),
    },
  );
  return {
    post: PostSummarySchema.parse(data.post),
    jobs: z.array(PublishJobSummarySchema).parse(data.jobs),
  };
}

export async function publishPostNowApi(
  workspaceId: string,
  postId: string,
): Promise<{ post: PostSummary; jobs: PublishJobSummary[] }> {
  const data = await fetchJson<{ post: unknown; jobs: unknown }>(
    `/api/v1/workspaces/${workspaceId}/posts/${postId}/publish-now`,
    { method: "POST" },
  );
  return {
    post: PostSummarySchema.parse(data.post),
    jobs: z.array(PublishJobSummarySchema).parse(data.jobs),
  };
}

export async function cancelPostScheduleApi(
  workspaceId: string,
  postId: string,
): Promise<PostSummary> {
  const data = await fetchJson<{ post: unknown }>(
    `/api/v1/workspaces/${workspaceId}/posts/${postId}/cancel-schedule`,
    { method: "POST" },
  );
  return PostSummarySchema.parse(data.post);
}

export async function fetchPublishJobs(workspaceId: string): Promise<PublishJobSummary[]> {
  const data = await fetchJson<{ jobs: unknown }>(
    `/api/v1/workspaces/${workspaceId}/publishing/jobs`,
  );
  return z.array(PublishJobSummarySchema).parse(data.jobs);
}

export async function fetchCalendarPosts(
  workspaceId: string,
  filters?: { status?: string; provider?: string },
): Promise<PostSummary[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== "all") params.set("status", filters.status);
  if (filters?.provider && filters.provider !== "all") params.set("provider", filters.provider);
  const qs = params.toString();
  const data = await fetchJson<{ posts: unknown }>(
    `/api/v1/workspaces/${workspaceId}/calendar${qs ? `?${qs}` : ""}`,
  );
  return z.array(PostSummarySchema).parse(data.posts);
}

export async function rescheduleCalendarPostApi(
  workspaceId: string,
  postId: string,
  scheduledAt: string,
): Promise<PostSummary> {
  const data = await fetchJson<{ post: unknown }>(
    `/api/v1/workspaces/${workspaceId}/calendar/${postId}/reschedule`,
    {
      method: "PATCH",
      body: JSON.stringify({ scheduledAt }),
    },
  );
  return PostSummarySchema.parse(data.post);
}

export async function fetchWorkspaceNotifications(
  workspaceId: string,
): Promise<NotificationSummary[]> {
  const data = await fetchJson<{ notifications: unknown }>(
    `/api/v1/workspaces/${workspaceId}/notifications`,
  );
  return z.array(NotificationSummarySchema).parse(data.notifications);
}

export async function markNotificationReadApi(
  workspaceId: string,
  notificationId: string,
): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/notifications/${notificationId}/read`, {
    method: "POST",
  });
}

export interface AnalyticsSnapshotItem {
  id: string;
  provider: string;
  metricDate: string;
  metrics: {
    impressions: number;
    reach: number;
    engagements: number;
    clicks: number;
    followers: number;
  };
  source: string;
  fetchedAt: string;
}

export async function fetchWorkspaceAnalytics(
  workspaceId: string,
  provider?: string,
): Promise<{
  snapshots: AnalyticsSnapshotItem[];
  accountCapabilities: Array<{
    id: string;
    provider: string;
    displayName: string;
    analyticsSupported: boolean;
  }>;
}> {
  const qs = provider && provider !== "all" ? `?provider=${encodeURIComponent(provider)}` : "";
  return fetchJson(`/api/v1/workspaces/${workspaceId}/analytics${qs}`);
}

export interface InboxItemSummary {
  id: string;
  provider: string;
  itemType: string;
  authorName: string;
  authorHandle: string | null;
  body: string;
  status: "unread" | "read" | "resolved";
  replyText: string | null;
  repliedAt: string | null;
  receivedAt: string;
  replySupported: boolean;
}

export async function fetchWorkspaceInbox(
  workspaceId: string,
  provider?: string,
): Promise<InboxItemSummary[]> {
  const qs = provider && provider !== "all" ? `?provider=${encodeURIComponent(provider)}` : "";
  const data = await fetchJson<{ items: InboxItemSummary[] }>(
    `/api/v1/workspaces/${workspaceId}/inbox${qs}`,
  );
  return data.items;
}

export async function resolveInboxItemApi(workspaceId: string, itemId: string): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/inbox/${itemId}/resolve`, {
    method: "POST",
  });
}

export async function replyInboxItemApi(
  workspaceId: string,
  itemId: string,
  replyText: string,
): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/inbox/${itemId}/reply`, {
    method: "POST",
    body: JSON.stringify({ replyText }),
  });
}

export async function fetchWorkspaceAutomations(workspaceId: string): Promise<{
  automations: AutomationSummary[];
  runs: AutomationRunSummary[];
}> {
  const data = await fetchJson<{ automations: unknown; runs: unknown }>(
    `/api/v1/workspaces/${workspaceId}/automations`,
  );
  return {
    automations: z.array(AutomationSummarySchema).parse(data.automations),
    runs: z.array(AutomationRunSummarySchema).parse(data.runs),
  };
}

export async function createAutomationApi(
  workspaceId: string,
  input: CreateAutomationInput,
): Promise<AutomationSummary> {
  const data = await fetchJson<{ automation: unknown }>(
    `/api/v1/workspaces/${workspaceId}/automations`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return AutomationSummarySchema.parse(data.automation);
}

export async function toggleAutomationApi(
  workspaceId: string,
  automationId: string,
  enable: boolean,
): Promise<void> {
  await fetchJson(
    `/api/v1/workspaces/${workspaceId}/automations/${automationId}/${enable ? "resume" : "pause"}`,
    { method: "POST" },
  );
}

export async function runAutomationNowApi(
  workspaceId: string,
  automationId: string,
): Promise<AutomationRunSummary> {
  const data = await fetchJson<{ run: unknown }>(
    `/api/v1/workspaces/${workspaceId}/automations/${automationId}/run-now`,
    { method: "POST" },
  );
  return AutomationRunSummarySchema.parse(data.run);
}

export async function deleteAutomationApi(
  workspaceId: string,
  automationId: string,
): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}/automations/${automationId}`, {
    method: "DELETE",
  });
}

export async function deleteWorkspaceApi(workspaceId: string): Promise<void> {
  await fetchJson(`/api/v1/workspaces/${workspaceId}`, {
    method: "DELETE",
  });
}

export async function fetchWorkspaceIntegrationsConfig(
  workspaceId: string,
): Promise<WorkspaceIntegrationsConfigSummary> {
  const data = await fetchJson<{ config: WorkspaceIntegrationsConfigSummary }>(
    `/api/v1/workspaces/${workspaceId}/integrations-config`,
  );
  return data.config;
}

export async function updateWorkspaceIntegrationsConfigApi(
  workspaceId: string,
  payload: UpdateWorkspaceIntegrationsConfigInput,
): Promise<WorkspaceIntegrationsConfigSummary> {
  const data = await fetchJson<{ config: WorkspaceIntegrationsConfigSummary }>(
    `/api/v1/workspaces/${workspaceId}/integrations-config`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return data.config;
}
