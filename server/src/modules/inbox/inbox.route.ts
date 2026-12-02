import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import { validateBody } from "../../middleware/validate.js";
import { InboxItemModel } from "../../models/InboxItem.js";
import { SocialAccountModel } from "../../models/SocialAccount.js";

const ReplyInputSchema = z.object({
  replyText: z.string().trim().min(1, "Reply text is required").max(2000),
});

export const workspaceInboxRouter = Router({ mergeParams: true });

workspaceInboxRouter.use(requireAuth);

workspaceInboxRouter.get(
  "/",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  async (req, res, next) => {
    try {
      const workspaceId = String(req.params.workspaceId);
      const provider = typeof req.query.provider === "string" ? req.query.provider : undefined;
      const status = typeof req.query.status === "string" ? req.query.status : undefined;

      const query: Record<string, unknown> = { workspaceId };
      if (provider && provider !== "all") query.provider = provider;
      if (status && status !== "all") query.status = status;

      const [items, accounts] = await Promise.all([
        InboxItemModel.find(query).sort({ receivedAt: -1 }).limit(100),
        SocialAccountModel.find({ workspaceId }),
      ]);

      const accountMap = new Map(accounts.map((a) => [String(a._id), a]));

      res.status(200).json({
        items: items.map((item) => {
          const acc = accountMap.get(String(item.socialAccountId));
          return {
            id: String(item._id),
            provider: item.provider,
            itemType: item.itemType,
            authorName: item.authorName,
            authorHandle: item.authorHandle,
            body: item.body,
            status: item.status,
            replyText: item.replyText,
            repliedAt: item.repliedAt ? item.repliedAt.toISOString() : null,
            receivedAt: item.receivedAt.toISOString(),
            replySupported: Boolean(acc?.capabilities.replies),
          };
        }),
      });
    } catch (err) {
      next(err);
    }
  },
);

workspaceInboxRouter.post(
  "/:itemId/resolve",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  async (req, res, next) => {
    try {
      const workspaceId = String(req.params.workspaceId);
      const itemId = String(req.params.itemId);
      if (!mongoose.isValidObjectId(itemId)) {
        throw new AppError(400, "INVALID_INBOX_ID", "Invalid inbox item ID.");
      }

      const item = await InboxItemModel.findOneAndUpdate(
        { _id: itemId, workspaceId },
        { $set: { status: "resolved" } },
        { new: true },
      );
      if (!item) {
        throw new AppError(404, "INBOX_ITEM_NOT_FOUND", "Inbox item not found.");
      }

      res.status(200).json({ id: String(item._id), status: item.status });
    } catch (err) {
      next(err);
    }
  },
);

workspaceInboxRouter.post(
  "/:itemId/reply",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  validateBody(ReplyInputSchema),
  async (req, res, next) => {
    try {
      const workspaceId = String(req.params.workspaceId);
      const itemId = String(req.params.itemId);
      if (!mongoose.isValidObjectId(itemId)) {
        throw new AppError(400, "INVALID_INBOX_ID", "Invalid inbox item ID.");
      }

      const item = await InboxItemModel.findOne({ _id: itemId, workspaceId });
      if (!item) {
        throw new AppError(404, "INBOX_ITEM_NOT_FOUND", "Inbox item not found.");
      }

      const account = await SocialAccountModel.findOne({
        _id: item.socialAccountId,
        workspaceId,
      });

      if (!account?.capabilities.replies) {
        throw new AppError(
          403,
          "CAPABILITY_UNAVAILABLE",
          `Replying to ${item.provider} ${item.itemType}s is unavailable for this account's granted permissions.`,
        );
      }

      const { replyText } = req.body as { replyText: string };
      item.replyText = replyText;
      item.repliedAt = new Date();
      item.status = "resolved";
      await item.save();

      res.status(200).json({
        id: String(item._id),
        status: item.status,
        replyText: item.replyText,
        repliedAt: item.repliedAt.toISOString(),
      });
    } catch (err) {
      next(err);
    }
  },
);
