import { ReschedulePostInputSchema, type ReschedulePostInput } from "@socialmax/shared";
import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import { validateBody } from "../../middleware/validate.js";
import { PostModel } from "../../models/Post.js";
import { PublishJobModel } from "../../models/PublishJob.js";
import { listWorkspacePosts } from "../posts/posts.service.js";

export const workspaceCalendarRouter = Router({ mergeParams: true });

workspaceCalendarRouter.use(requireAuth);

workspaceCalendarRouter.get(
  "/",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  async (req, res, next) => {
    try {
      const status = typeof req.query.status === "string" ? req.query.status : undefined;
      const provider = typeof req.query.provider === "string" ? req.query.provider : undefined;

      let posts = await listWorkspacePosts(String(req.params.workspaceId), status);
      if (provider) {
        posts = posts.filter((p) => p.variants.some((v) => v.provider === provider));
      }
      res.status(200).json({ posts });
    } catch (err) {
      next(err);
    }
  },
);

workspaceCalendarRouter.patch(
  "/:postId/reschedule",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  validateBody(ReschedulePostInputSchema),
  async (req, res, next) => {
    try {
      const workspaceId = String(req.params.workspaceId);
      const postId = String(req.params.postId);
      if (!mongoose.isValidObjectId(postId)) {
        throw new AppError(400, "INVALID_POST_ID", "Invalid post ID.");
      }

      const post = await PostModel.findOne({ _id: postId, workspaceId });
      if (!post) {
        throw new AppError(404, "POST_NOT_FOUND", "Post not found.");
      }

      const { scheduledAt } = req.body as ReschedulePostInput;
      const nextDate = new Date(scheduledAt);
      post.scheduledAt = nextDate;
      await post.save();

      await PublishJobModel.updateMany(
        { postId: post._id, workspaceId, status: "queued" },
        { $set: { scheduledAt: nextDate } },
      );

      const all = await listWorkspacePosts(workspaceId);
      const updated = all.find((p) => p.id === postId);
      res.status(200).json({ post: updated });
    } catch (err) {
      next(err);
    }
  },
);
