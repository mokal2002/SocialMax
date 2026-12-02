import type { CreatePostInput, UpdatePostInput } from "@socialmax/shared";
import type { NextFunction, Request, Response } from "express";
import {
  approveWorkspacePost,
  createWorkspacePost,
  deleteWorkspacePost,
  listWorkspacePosts,
  rejectWorkspacePost,
  submitPostForApproval,
  updateWorkspacePost,
} from "./posts.service.js";

export async function listPostsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const posts = await listWorkspacePosts(String(req.params.workspaceId), status);
    res.status(200).json({ posts });
  } catch (error) {
    next(error);
  }
}

export async function createPostHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const post = await createWorkspacePost(
      String(req.params.workspaceId),
      String(req.auth!.user._id),
      req.body as CreatePostInput,
    );
    res.status(201).json({ post });
  } catch (error) {
    next(error);
  }
}

export async function updatePostHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const post = await updateWorkspacePost(
      String(req.params.workspaceId),
      String(req.params.postId),
      String(req.auth!.user._id),
      req.body as UpdatePostInput,
    );
    res.status(200).json({ post });
  } catch (error) {
    next(error);
  }
}

export async function submitApprovalHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const post = await submitPostForApproval(
      String(req.params.workspaceId),
      String(req.params.postId),
      String(req.auth!.user._id),
    );
    res.status(200).json({ post });
  } catch (error) {
    next(error);
  }
}

export async function approvePostHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const post = await approveWorkspacePost(
      String(req.params.workspaceId),
      String(req.params.postId),
      String(req.auth!.user._id),
    );
    res.status(200).json({ post });
  } catch (error) {
    next(error);
  }
}

export async function rejectPostHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const notes = typeof req.body?.notes === "string" ? req.body.notes : undefined;
    const post = await rejectWorkspacePost(
      String(req.params.workspaceId),
      String(req.params.postId),
      String(req.auth!.user._id),
      notes,
    );
    res.status(200).json({ post });
  } catch (error) {
    next(error);
  }
}

export async function deletePostHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteWorkspacePost(
      String(req.params.workspaceId),
      String(req.params.postId),
      String(req.auth!.user._id),
    );
    res.status(200).json({ deleted: true });
  } catch (error) {
    next(error);
  }
}
