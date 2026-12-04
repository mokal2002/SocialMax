import crypto from "node:crypto";
import type {
  AuthSessionResponse,
  LoginInput,
  RegisterInput,
  UserSummary,
  WorkspaceSummary,
} from "@socialmax/shared";
import { AppError } from "../../middleware/errorHandler.js";
import { SessionModel } from "../../models/Session.js";
import { UserModel, type UserDocument } from "../../models/User.js";
import { WorkspaceModel, type WorkspaceDocument } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";
import { recordAuditLog } from "../../utils/audit.js";
import { generateOpaqueToken, hashSessionToken } from "../../utils/crypto.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function toUserSummary(user: UserDocument): UserSummary {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toWorkspaceSummary(
  workspace: WorkspaceDocument,
  role: WorkspaceSummary["role"],
): WorkspaceSummary {
  return {
    id: String(workspace._id),
    name: workspace.name,
    slug: workspace.slug,
    ownerId: String(workspace.ownerId),
    timezone: workspace.timezone,
    brandVoice: workspace.brandVoice,
    brandGuidelines: workspace.brandGuidelines,
    role,
    createdAt: workspace.createdAt.toISOString(),
  };
}

export function buildWorkspaceSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "workspace"}-${suffix}`;
}

export async function listUserWorkspaces(userId: string): Promise<WorkspaceSummary[]> {
  const memberships = await WorkspaceMemberModel.find({
    userId,
    status: "active",
  })
    .populate<{ workspaceId: WorkspaceDocument | null }>("workspaceId")
    .sort({ createdAt: 1 });

  const results: WorkspaceSummary[] = [];
  for (const membership of memberships) {
    if (membership.workspaceId) {
      results.push(toWorkspaceSummary(membership.workspaceId, membership.role));
    }
  }
  return results;
}

async function createSessionForUser(
  user: UserDocument,
  meta: { userAgent: string | null; ipAddress: string | null },
): Promise<{ rawSessionToken: string; csrfToken: string }> {
  const rawSessionToken = generateOpaqueToken(32);
  const csrfToken = generateOpaqueToken(24);
  const tokenHash = hashSessionToken(rawSessionToken);

  await SessionModel.create({
    tokenHash,
    userId: user._id,
    csrfToken,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    userAgent: meta.userAgent,
    ipAddress: meta.ipAddress,
  });

  return { rawSessionToken, csrfToken };
}

export async function registerUser(
  input: RegisterInput,
  meta: { userAgent: string | null; ipAddress: string | null },
): Promise<{ sessionPayload: AuthSessionResponse; rawSessionToken: string }> {
  const existing = await UserModel.findOne({ email: input.email });
  if (existing) {
    throw new AppError(409, "EMAIL_IN_USE", "An account with this email already exists.");
  }

  if (input.workspaceName?.trim() && input.workspaceName.trim() === input.password) {
    throw new AppError(
      400,
      "INVALID_WORKSPACE_NAME",
      "Workspace name cannot be the same as your password.",
    );
  }

  const passwordHash = await hashPassword(input.password);
  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    passwordHash,
  });

  const defaultWsName = input.name.trim() ? `${input.name.trim()}'s Workspace` : "My Workspace";
  const wsName = input.workspaceName?.trim() || defaultWsName;
  const workspace = await WorkspaceModel.create({
    name: wsName,
    slug: buildWorkspaceSlug(wsName),
    ownerId: user._id,
    timezone: "UTC",
  });

  await WorkspaceMemberModel.create({
    workspaceId: workspace._id,
    userId: user._id,
    role: "owner",
    status: "active",
  });

  const { rawSessionToken, csrfToken } = await createSessionForUser(user, meta);

  await recordAuditLog({
    workspaceId: workspace._id,
    actorUserId: user._id,
    action: "user.registered",
    resourceType: "user",
    resourceId: String(user._id),
    metadata: { workspaceId: String(workspace._id) },
  });

  return {
    rawSessionToken,
    sessionPayload: {
      user: toUserSummary(user),
      workspaces: [toWorkspaceSummary(workspace, "owner")],
      csrfToken,
    },
  };
}

export async function loginUser(
  input: LoginInput,
  meta: { userAgent: string | null; ipAddress: string | null },
): Promise<{ sessionPayload: AuthSessionResponse; rawSessionToken: string }> {
  const user = await UserModel.findOne({ email: input.email });
  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const { rawSessionToken, csrfToken } = await createSessionForUser(user, meta);
  const workspaces = await listUserWorkspaces(String(user._id));

  return {
    rawSessionToken,
    sessionPayload: {
      user: toUserSummary(user),
      workspaces,
      csrfToken,
    },
  };
}

export async function logoutSession(sessionId: string): Promise<void> {
  await SessionModel.deleteOne({ _id: sessionId });
}
