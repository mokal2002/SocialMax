import { Router } from "express";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import {
  createSocialConnectUrlHandler,
  disconnectSocialAccountHandler,
  listSocialAccountsHandler,
  socialOAuthCallbackHandler,
} from "./socialAccounts.controller.js";

export const workspaceSocialAccountsRouter = Router({ mergeParams: true });

workspaceSocialAccountsRouter.use(requireAuth);

workspaceSocialAccountsRouter.get(
  "/",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  listSocialAccountsHandler,
);

workspaceSocialAccountsRouter.post(
  "/:provider/connect-url",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  createSocialConnectUrlHandler,
);

workspaceSocialAccountsRouter.delete(
  "/:accountId",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  disconnectSocialAccountHandler,
);

export const socialOAuthCallbackRouter = Router();
socialOAuthCallbackRouter.get("/:provider/callback", socialOAuthCallbackHandler);
