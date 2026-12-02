import type { SchedulePostInput } from "@socialmax/shared";
import type { NextFunction, Request, Response } from "express";
import {
  cancelWorkspacePostSchedule,
  listWorkspacePublishJobs,
  publishWorkspacePostNow,
  scheduleWorkspacePost,
} from "./publishing.service.js";

export async function schedulePostHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as SchedulePostInput;
    const result = await scheduleWorkspacePost(
      String(req.params.workspaceId),
      String(req.params.postId),
      String(req.auth!.user._id),
      input.scheduledAt,
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function publishNowHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await publishWorkspacePostNow(
      String(req.params.workspaceId),
      String(req.params.postId),
      String(req.auth!.user._id),
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function cancelScheduleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const post = await cancelWorkspacePostSchedule(
      String(req.params.workspaceId),
      String(req.params.postId),
      String(req.auth!.user._id),
    );
    res.status(200).json({ post });
  } catch (error) {
    next(error);
  }
}

export async function listPublishJobsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const jobs = await listWorkspacePublishJobs(String(req.params.workspaceId));
    res.status(200).json({ jobs });
  } catch (error) {
    next(error);
  }
}
