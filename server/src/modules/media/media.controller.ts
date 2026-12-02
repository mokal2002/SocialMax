import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import {
  completeGoogleDriveCallback,
  createGoogleDriveConnectUrl,
  deleteWorkspaceMedia,
  disconnectGoogleDrive,
  getDriveConnectionStatus,
  listWorkspaceMedia,
  uploadWorkspaceMedia,
} from "./media.service.js";

export async function listMediaHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    const mimeType = typeof req.query.mimeType === "string" ? req.query.mimeType : undefined;
    const assets = await listWorkspaceMedia(String(req.params.workspaceId), { q, mimeType });
    res.status(200).json({ assets });
  } catch (error) {
    next(error);
  }
}

export async function uploadMediaHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError(400, "MISSING_FILE", "No media file was provided.");
    }
    const folderName = typeof req.body?.folderName === "string" ? req.body.folderName : undefined;
    const asset = await uploadWorkspaceMedia(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      req.file,
      { folderName },
    );
    res.status(201).json({ asset });
  } catch (error) {
    next(error);
  }
}

export async function deleteMediaHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteWorkspaceMedia(
      String(req.params.workspaceId),
      String(req.params.mediaId),
      String(req.auth!.user._id),
    );
    res.status(200).json({ deleted: true });
  } catch (error) {
    next(error);
  }
}

export async function getDriveStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const drive = await getDriveConnectionStatus(String(req.params.workspaceId));
    res.status(200).json({ drive });
  } catch (error) {
    next(error);
  }
}

export async function createDriveConnectUrlHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authUrl = await createGoogleDriveConnectUrl(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
    );
    res.status(200).json({ authUrl });
  } catch (error) {
    next(error);
  }
}

export async function disconnectDriveHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await disconnectGoogleDrive(String(req.params.workspaceId), String(req.auth!.user._id));
    res.status(200).json({ disconnected: true });
  } catch (error) {
    next(error);
  }
}

export async function googleDriveCallbackHandler(req: Request, res: Response): Promise<void> {
  const errorParam = typeof req.query.error === "string" ? req.query.error : null;
  if (errorParam) {
    res.redirect(`${env.CLIENT_URL}/media?drive=error&reason=${encodeURIComponent(errorParam)}`);
    return;
  }

  const code = typeof req.query.code === "string" ? req.query.code : null;
  const state = typeof req.query.state === "string" ? req.query.state : null;
  if (!code || !state) {
    res.redirect(`${env.CLIENT_URL}/media?drive=error&reason=missing_code_or_state`);
    return;
  }

  try {
    await completeGoogleDriveCallback(code, state);
    res.redirect(`${env.CLIENT_URL}/media?drive=connected`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "oauth_failed";
    res.redirect(`${env.CLIENT_URL}/media?drive=error&reason=${encodeURIComponent(message)}`);
  }
}
