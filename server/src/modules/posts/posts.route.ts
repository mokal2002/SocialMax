import { CreatePostInputSchema, UpdatePostInputSchema } from "@socialmax/shared";
import { Router } from "express";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  approvePostHandler,
  createPostHandler,
  deletePostHandler,
  listPostsHandler,
  rejectPostHandler,
  submitApprovalHandler,
  updatePostHandler,
} from "./posts.controller.js";

export const workspacePostsRouter = Router({ mergeParams: true });

workspacePostsRouter.use(requireAuth);

workspacePostsRouter.get(
  "/",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  listPostsHandler,
);

workspacePostsRouter.post(
  "/",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  validateBody(CreatePostInputSchema),
  createPostHandler,
);

workspacePostsRouter.patch(
  "/:postId",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  validateBody(UpdatePostInputSchema),
  updatePostHandler,
);

workspacePostsRouter.post(
  "/:postId/submit-approval",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  submitApprovalHandler,
);

workspacePostsRouter.post(
  "/:postId/approve",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  approvePostHandler,
);

workspacePostsRouter.post(
  "/:postId/reject",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  rejectPostHandler,
);

workspacePostsRouter.delete(
  "/:postId",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  deletePostHandler,
);
