import type { WorkspaceRole } from "@socialmax/shared";
import type { NextFunction, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { SessionModel, type SessionDocument } from "../models/Session.js";
import { UserModel, type UserDocument } from "../models/User.js";
import { WorkspaceMemberModel, type WorkspaceMemberDocument } from "../models/WorkspaceMember.js";
import { hashSessionToken, safeCompareStrings } from "../utils/crypto.js";
import { AppError } from "./errorHandler.js";

export const SESSION_COOKIE_NAME = "socialmax_sid";
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface AuthContext {
  user: UserDocument;
  session: SessionDocument;
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthContext;
    workspaceMembership?: WorkspaceMemberDocument;
  }
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 100 : 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        "RATE_LIMITED",
        "Too many authentication attempts. Please wait a few minutes and try again.",
      ),
    );
  },
});

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (typeof rawToken !== "string" || rawToken.length < 16) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication required."));
      return;
    }

    const tokenHash = hashSessionToken(rawToken);
    const session = await SessionModel.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      next(new AppError(401, "UNAUTHORIZED", "Session is invalid or has expired."));
      return;
    }

    const user = await UserModel.findById(session.userId);
    if (!user) {
      await SessionModel.deleteOne({ _id: session._id });
      next(new AppError(401, "UNAUTHORIZED", "Account no longer exists."));
      return;
    }

    req.auth = { user, session };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  if (!req.auth) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required."));
    return;
  }

  const headerToken = req.header("x-csrf-token");
  if (!headerToken || !safeCompareStrings(headerToken, req.auth.session.csrfToken)) {
    next(new AppError(403, "CSRF_INVALID", "Invalid or missing CSRF token."));
    return;
  }

  next();
}

export function requireWorkspaceRole(allowedRoles: readonly WorkspaceRole[]) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new AppError(401, "UNAUTHORIZED", "Authentication required."));
        return;
      }

      const workspaceId = req.params.workspaceId;
      if (!workspaceId || !mongoose.isValidObjectId(workspaceId)) {
        next(new AppError(400, "INVALID_WORKSPACE_ID", "Invalid workspace ID."));
        return;
      }

      const membership = await WorkspaceMemberModel.findOne({
        workspaceId,
        userId: req.auth.user._id,
        status: "active",
      });

      if (!membership) {
        next(new AppError(403, "FORBIDDEN", "You do not have access to this workspace."));
        return;
      }

      if (!allowedRoles.includes(membership.role)) {
        next(
          new AppError(
            403,
            "INSUFFICIENT_ROLE",
            "Your workspace role does not permit this action.",
          ),
        );
        return;
      }

      req.workspaceMembership = membership;
      next();
    } catch (error) {
      next(error);
    }
  };
}
