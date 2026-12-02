import { Router } from "express";
import { requireAuth, requireWorkspaceRole } from "../../middleware/auth.js";
import { listPublishJobsHandler } from "./publishing.controller.js";

export const workspacePublishingRouter = Router({ mergeParams: true });

workspacePublishingRouter.use(requireAuth);

workspacePublishingRouter.get(
  "/jobs",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  listPublishJobsHandler,
);
