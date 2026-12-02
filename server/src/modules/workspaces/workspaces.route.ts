import {
  CreateWorkspaceInputSchema,
  InviteMemberInputSchema,
  UpdateMemberRoleInputSchema,
  UpdateWorkspaceInputSchema,
  UpdateWorkspaceIntegrationsConfigSchema,
} from "@socialmax/shared";
import { Router } from "express";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  createWorkspaceHandler,
  deleteWorkspaceHandler,
  getIntegrationsConfigHandler,
  getWorkspaceHandler,
  inviteMemberHandler,
  listAuditLogsHandler,
  listMembersHandler,
  listWorkspacesHandler,
  removeMemberHandler,
  updateIntegrationsConfigHandler,
  updateMemberRoleHandler,
  updateWorkspaceHandler,
} from "./workspaces.controller.js";

export const workspacesRouter = Router();

workspacesRouter.use(requireAuth);

workspacesRouter.get("/", listWorkspacesHandler);
workspacesRouter.post(
  "/",
  requireCsrf,
  validateBody(CreateWorkspaceInputSchema),
  createWorkspaceHandler,
);

workspacesRouter.get(
  "/:workspaceId",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  getWorkspaceHandler,
);

workspacesRouter.patch(
  "/:workspaceId",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  validateBody(UpdateWorkspaceInputSchema),
  updateWorkspaceHandler,
);

workspacesRouter.get(
  "/:workspaceId/members",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  listMembersHandler,
);

workspacesRouter.post(
  "/:workspaceId/members",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  validateBody(InviteMemberInputSchema),
  inviteMemberHandler,
);

workspacesRouter.patch(
  "/:workspaceId/members/:memberId",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  validateBody(UpdateMemberRoleInputSchema),
  updateMemberRoleHandler,
);

workspacesRouter.delete(
  "/:workspaceId/members/:memberId",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  removeMemberHandler,
);

workspacesRouter.get(
  "/:workspaceId/audit-logs",
  requireWorkspaceRole(["owner", "admin"]),
  listAuditLogsHandler,
);

workspacesRouter.get(
  "/:workspaceId/integrations-config",
  requireWorkspaceRole(["owner", "admin"]),
  getIntegrationsConfigHandler,
);

workspacesRouter.patch(
  "/:workspaceId/integrations-config",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  validateBody(UpdateWorkspaceIntegrationsConfigSchema),
  updateIntegrationsConfigHandler,
);

workspacesRouter.delete(
  "/:workspaceId",
  requireCsrf,
  requireWorkspaceRole(["owner"]),
  deleteWorkspaceHandler,
);
