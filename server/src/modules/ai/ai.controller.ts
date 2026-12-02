import type {
  GenerateAiImageInput,
  GenerateAiTextInput,
  GenerateAiVideoInput,
} from "@socialmax/shared";
import type { NextFunction, Request, Response } from "express";
import {
  cancelWorkspaceAiJob,
  generateWorkspaceAiImage,
  generateWorkspaceAiText,
  getAiProviderStatus,
  getWorkspaceAiJob,
  listWorkspaceAiHistory,
  resolveWorkspaceAiTextProviders,
  startWorkspaceAiVideo,
} from "./ai.service.js";

export async function getAiStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const providers = await resolveWorkspaceAiTextProviders(String(req.params.workspaceId));
    const status = getAiProviderStatus(providers);
    res.status(200).json({ status });
  } catch (error) {
    next(error);
  }
}

export async function listAiHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const jobs = await listWorkspaceAiHistory(String(req.params.workspaceId));
    res.status(200).json({ jobs });
  } catch (error) {
    next(error);
  }
}

export async function generateAiTextHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const job = await generateWorkspaceAiText(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      req.body as GenerateAiTextInput,
    );
    res.status(201).json({ job });
  } catch (error) {
    next(error);
  }
}

export async function generateAiImageHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await generateWorkspaceAiImage(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      req.body as GenerateAiImageInput,
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function generateAiVideoHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const job = await startWorkspaceAiVideo(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      req.body as GenerateAiVideoInput,
    );
    res.status(202).json({ job });
  } catch (error) {
    next(error);
  }
}

export async function getAiJobHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const job = await getWorkspaceAiJob(String(req.params.workspaceId), String(req.params.jobId));
    res.status(200).json({ job });
  } catch (error) {
    next(error);
  }
}

export async function cancelAiJobHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const job = await cancelWorkspaceAiJob(
      String(req.params.workspaceId),
      String(req.params.jobId),
    );
    res.status(200).json({ job });
  } catch (error) {
    next(error);
  }
}
