import {
  GenerateAiImageInputSchema,
  GenerateAiTextInputSchema,
  GenerateAiVideoInputSchema,
} from "@socialmax/shared";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../../config/env.js";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import { validateBody } from "../../middleware/validate.js";
import {
  cancelAiJobHandler,
  generateAiImageHandler,
  generateAiTextHandler,
  generateAiVideoHandler,
  getAiJobHandler,
  getAiStatusHandler,
  listAiHistoryHandler,
} from "./ai.controller.js";

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 100 : 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        "AI_RATE_LIMITED",
        "AI generation rate limit reached. Please wait a few minutes.",
      ),
    );
  },
});

export const workspaceAiRouter = Router({ mergeParams: true });

workspaceAiRouter.use(requireAuth);

workspaceAiRouter.get(
  "/status",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  getAiStatusHandler,
);

workspaceAiRouter.get(
  "/history",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  listAiHistoryHandler,
);

workspaceAiRouter.get(
  "/jobs/:jobId",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  getAiJobHandler,
);

workspaceAiRouter.post(
  "/jobs/:jobId/cancel",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  cancelAiJobHandler,
);

workspaceAiRouter.post(
  "/generate-text",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  aiRateLimiter,
  validateBody(GenerateAiTextInputSchema),
  generateAiTextHandler,
);

workspaceAiRouter.post(
  "/generate-image",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  aiRateLimiter,
  validateBody(GenerateAiImageInputSchema),
  generateAiImageHandler,
);

workspaceAiRouter.post(
  "/generate-video",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  aiRateLimiter,
  validateBody(GenerateAiVideoInputSchema),
  generateAiVideoHandler,
);
