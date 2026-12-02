import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import {
  completeSocialOAuthCallback,
  createSocialConnectUrl,
  disconnectSocialAccount,
  listWorkspaceProviderSetupStatuses,
  listWorkspaceSocialAccounts,
} from "./socialAccounts.service.js";

export async function listSocialAccountsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workspaceId = String(req.params.workspaceId);
    const [accounts, providers] = await Promise.all([
      listWorkspaceSocialAccounts(workspaceId),
      listWorkspaceProviderSetupStatuses(workspaceId),
    ]);
    res.status(200).json({ accounts, providers });
  } catch (error) {
    next(error);
  }
}

export async function createSocialConnectUrlHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authUrl = await createSocialConnectUrl(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      String(req.params.provider),
    );
    res.status(200).json({ authUrl });
  } catch (error) {
    next(error);
  }
}

export async function disconnectSocialAccountHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await disconnectSocialAccount(
      String(req.params.workspaceId),
      String(req.params.accountId),
      String(req.auth!.user._id),
    );
    res.status(200).json({ disconnected: true });
  } catch (error) {
    next(error);
  }
}

export async function socialOAuthCallbackHandler(req: Request, res: Response): Promise<void> {
  const provider = String(req.params.provider);
  const errorParam = typeof req.query.error === "string" ? req.query.error : null;
  if (errorParam) {
    res.redirect(`${env.CLIENT_URL}/accounts?oauth=error&reason=${encodeURIComponent(errorParam)}`);
    return;
  }

  const code = typeof req.query.code === "string" ? req.query.code : null;
  const state = typeof req.query.state === "string" ? req.query.state : null;
  if (!code || !state) {
    res.redirect(`${env.CLIENT_URL}/accounts?oauth=error&reason=missing_code_or_state`);
    return;
  }

  try {
    const result = await completeSocialOAuthCallback(provider, code, state);
    res.redirect(
      `${env.CLIENT_URL}/accounts?oauth=connected&provider=${encodeURIComponent(provider)}&count=${result.connectedCount}`,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "oauth_failed";
    res.redirect(`${env.CLIENT_URL}/accounts?oauth=error&reason=${encodeURIComponent(message)}`);
  }
}
