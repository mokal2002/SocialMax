import { Router } from "express";
import multer from "multer";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import { MAX_MEDIA_UPLOAD_BYTES } from "../../utils/fileSafety.js";
import {
  createDriveConnectUrlHandler,
  deleteMediaHandler,
  disconnectDriveHandler,
  getDriveStatusHandler,
  googleDriveCallbackHandler,
  listMediaHandler,
  uploadMediaHandler,
} from "./media.controller.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_MEDIA_UPLOAD_BYTES,
    files: 1,
  },
});

export const workspaceMediaRouter = Router({ mergeParams: true });

workspaceMediaRouter.use(requireAuth);

workspaceMediaRouter.get(
  "/",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  listMediaHandler,
);

workspaceMediaRouter.post(
  "/upload",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  upload.single("file"),
  uploadMediaHandler,
);

workspaceMediaRouter.delete(
  "/:mediaId",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  deleteMediaHandler,
);

workspaceMediaRouter.get(
  "/drive/status",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  getDriveStatusHandler,
);

workspaceMediaRouter.post(
  "/drive/connect-url",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  createDriveConnectUrlHandler,
);

workspaceMediaRouter.post(
  "/drive/disconnect",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  disconnectDriveHandler,
);

export const googleDriveIntegrationRouter = Router();
googleDriveIntegrationRouter.get("/callback", googleDriveCallbackHandler);
