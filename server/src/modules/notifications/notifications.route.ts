import { Router } from "express";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import {
  listWorkspaceNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications.service.js";

export const workspaceNotificationsRouter = Router({ mergeParams: true });

workspaceNotificationsRouter.use(requireAuth);

workspaceNotificationsRouter.get(
  "/",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  async (req, res, next) => {
    try {
      const notifications = await listWorkspaceNotifications(String(req.params.workspaceId));
      res.status(200).json({ notifications });
    } catch (err) {
      next(err);
    }
  },
);

workspaceNotificationsRouter.post(
  "/:notificationId/read",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  async (req, res, next) => {
    try {
      const notification = await markNotificationRead(
        String(req.params.workspaceId),
        String(req.params.notificationId),
      );
      res.status(200).json({ notification });
    } catch (err) {
      next(err);
    }
  },
);

workspaceNotificationsRouter.post(
  "/read-all",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  async (req, res, next) => {
    try {
      await markAllNotificationsRead(String(req.params.workspaceId));
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);
