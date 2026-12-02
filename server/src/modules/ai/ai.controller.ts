import type { GenerateAiTextInput } from "@socialmax/shared";
import type { NextFunction, Request, Response } from "express";
import {
  generateWorkspaceAiText,
  getAiProviderStatus,
  listWorkspaceAiHistory,
} from "./ai.service.js";

export function getAiStatusHandler(_req: Request, res: Response): void {
  const status = getAiProviderStatus();
  res.status(200).json({ status });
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
