import type { LoginInput, RegisterInput } from "@socialmax/shared";
import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import { SESSION_COOKIE_NAME } from "../../middleware/auth.js";
import {
  listUserWorkspaces,
  loginUser,
  logoutSession,
  registerUser,
  toUserSummary,
} from "./auth.service.js";

const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function setSessionCookie(res: Response, rawToken: string): void {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
  });
}

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as RegisterInput;
    const { sessionPayload, rawSessionToken } = await registerUser(input, {
      userAgent: req.header("user-agent") ?? null,
      ipAddress: req.ip ?? null,
    });
    setSessionCookie(res, rawSessionToken);
    res.status(201).json(sessionPayload);
  } catch (error) {
    next(error);
  }
}

export async function loginHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = req.body as LoginInput;
    const { sessionPayload, rawSessionToken } = await loginUser(input, {
      userAgent: req.header("user-agent") ?? null,
      ipAddress: req.ip ?? null,
    });
    setSessionCookie(res, rawSessionToken);
    res.status(200).json(sessionPayload);
  } catch (error) {
    next(error);
  }
}

export async function meHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.auth) {
      res
        .status(401)
        .json({ error: { code: "UNAUTHORIZED", message: "Authentication required." } });
      return;
    }
    const workspaces = await listUserWorkspaces(String(req.auth.user._id));
    res.status(200).json({
      user: toUserSummary(req.auth.user),
      workspaces,
      csrfToken: req.auth.session.csrfToken,
    });
  } catch (error) {
    next(error);
  }
}

export async function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (req.auth) {
      await logoutSession(String(req.auth.session._id));
    }
    clearSessionCookie(res);
    res.status(200).json({ loggedOut: true });
  } catch (error) {
    next(error);
  }
}

export function requestPasswordResetHandler(_req: Request, res: Response): void {
  res.status(202).json({
    accepted: true,
    deliveryConfigured: false,
    message:
      "If an account exists for that email, a reset flow will be triggered once an email provider is configured.",
  });
}

export function verifyEmailExtensionHandler(_req: Request, res: Response): void {
  res.status(202).json({
    accepted: true,
    deliveryConfigured: false,
    message: "Email verification delivery is not yet configured in this environment.",
  });
}
