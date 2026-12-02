import { z } from "zod";
import { WORKSPACE_ROLES } from "../constants.js";

export const RegisterInputSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email is required").max(255).toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password cannot exceed 128 characters"),
  workspaceName: z.string().trim().min(2).max(80).optional(),
});
export type RegisterInput = z.infer<typeof RegisterInputSchema>;

export const LoginInputSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(255).toLowerCase(),
  password: z.string().min(1, "Password is required").max(128),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const PasswordResetRequestSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(255).toLowerCase(),
});

export const UserSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  avatar: z.string().nullable(),
  emailVerifiedAt: z.string().nullable(),
  createdAt: z.string(),
});
export type UserSummary = z.infer<typeof UserSummarySchema>;

export const WorkspaceRoleSchema = z.enum(WORKSPACE_ROLES);

export const WorkspaceSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  ownerId: z.string(),
  timezone: z.string(),
  brandVoice: z.string(),
  brandGuidelines: z.string(),
  role: WorkspaceRoleSchema,
  createdAt: z.string(),
});
export type WorkspaceSummary = z.infer<typeof WorkspaceSummarySchema>;

export const AuthSessionResponseSchema = z.object({
  user: UserSummarySchema,
  workspaces: z.array(WorkspaceSummarySchema),
  csrfToken: z.string(),
});
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

export const CreateWorkspaceInputSchema = z.object({
  name: z.string().trim().min(2, "Workspace name must be at least 2 characters").max(80),
  timezone: z.string().trim().min(1).max(64).default("UTC"),
  brandVoice: z.string().trim().max(500).optional().default(""),
  brandGuidelines: z.string().trim().max(2000).optional().default(""),
});
export type CreateWorkspaceInput = z.infer<typeof CreateWorkspaceInputSchema>;

export const UpdateWorkspaceInputSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  brandVoice: z.string().trim().max(500).optional(),
  brandGuidelines: z.string().trim().max(2000).optional(),
});
export type UpdateWorkspaceInput = z.infer<typeof UpdateWorkspaceInputSchema>;

export const InviteMemberInputSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(255).toLowerCase(),
  role: z.enum(["admin", "editor", "viewer"]).default("editor"),
});
export type InviteMemberInput = z.infer<typeof InviteMemberInputSchema>;

export const UpdateMemberRoleInputSchema = z.object({
  role: z.enum(["admin", "editor", "viewer"]),
});
export type UpdateMemberRoleInput = z.infer<typeof UpdateMemberRoleInputSchema>;

export const WorkspaceMemberSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  userId: z.string(),
  name: z.string(),
  email: z.string(),
  role: WorkspaceRoleSchema,
  status: z.enum(["active", "invited"]),
  createdAt: z.string(),
});
export type WorkspaceMemberSummary = z.infer<typeof WorkspaceMemberSummarySchema>;
