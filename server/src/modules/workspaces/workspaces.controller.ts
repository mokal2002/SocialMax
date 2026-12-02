import type {
  CreateWorkspaceInput,
  InviteMemberInput,
  UpdateMemberRoleInput,
  UpdateWorkspaceInput,
  UpdateWorkspaceIntegrationsConfigInput,
} from "@socialmax/shared";
import type { NextFunction, Request, Response } from "express";
import { listUserWorkspaces } from "../auth/auth.service.js";
import {
  getWorkspaceIntegrationsConfigSummary,
  updateWorkspaceIntegrationsConfig,
} from "./integrationConfig.service.js";
import {
  createWorkspace,
  deleteWorkspaceAndData,
  getWorkspaceById,
  inviteWorkspaceMember,
  listWorkspaceAuditLogs,
  listWorkspaceMembers,
  removeWorkspaceMember,
  updateWorkspace,
  updateWorkspaceMemberRole,
} from "./workspaces.service.js";

export async function listWorkspacesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workspaces = await listUserWorkspaces(String(req.auth!.user._id));
    res.status(200).json({ workspaces });
  } catch (error) {
    next(error);
  }
}

export async function createWorkspaceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workspace = await createWorkspace(
      String(req.auth!.user._id),
      req.body as CreateWorkspaceInput,
    );
    res.status(201).json({ workspace });
  } catch (error) {
    next(error);
  }
}

export async function getWorkspaceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workspace = await getWorkspaceById(
      String(req.params.workspaceId),
      req.workspaceMembership!.role,
    );
    res.status(200).json({ workspace });
  } catch (error) {
    next(error);
  }
}

export async function updateWorkspaceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workspace = await updateWorkspace(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      req.workspaceMembership!.role,
      req.body as UpdateWorkspaceInput,
    );
    res.status(200).json({ workspace });
  } catch (error) {
    next(error);
  }
}

export async function listMembersHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const members = await listWorkspaceMembers(String(req.params.workspaceId));
    res.status(200).json({ members });
  } catch (error) {
    next(error);
  }
}

export async function inviteMemberHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const member = await inviteWorkspaceMember(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      req.body as InviteMemberInput,
    );
    res.status(201).json({ member });
  } catch (error) {
    next(error);
  }
}

export async function updateMemberRoleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const member = await updateWorkspaceMemberRole(
      String(req.params.workspaceId),
      String(req.params.memberId),
      String(req.auth!.user._id),
      req.body as UpdateMemberRoleInput,
    );
    res.status(200).json({ member });
  } catch (error) {
    next(error);
  }
}

export async function removeMemberHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await removeWorkspaceMember(
      String(req.params.workspaceId),
      String(req.params.memberId),
      String(req.auth!.user._id),
    );
    res.status(200).json({ removed: true });
  } catch (error) {
    next(error);
  }
}

export async function listAuditLogsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const logs = await listWorkspaceAuditLogs(String(req.params.workspaceId));
    res.status(200).json({ logs });
  } catch (error) {
    next(error);
  }
}

export async function deleteWorkspaceHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteWorkspaceAndData(String(req.params.workspaceId));
    res.status(200).json({ deleted: true });
  } catch (error) {
    next(error);
  }
}

export async function getIntegrationsConfigHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const config = await getWorkspaceIntegrationsConfigSummary(String(req.params.workspaceId));
    res.status(200).json({ config });
  } catch (error) {
    next(error);
  }
}

export async function updateIntegrationsConfigHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const config = await updateWorkspaceIntegrationsConfig(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      req.body as UpdateWorkspaceIntegrationsConfigInput,
    );
    res.status(200).json({ config });
  } catch (error) {
    next(error);
  }
}
