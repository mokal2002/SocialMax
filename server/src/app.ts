import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Router } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requestContextMiddleware } from "./middleware/requestContext.js";
import { sanitizeRequestInputs } from "./middleware/sanitize.js";
import { workspaceAiRouter } from "./modules/ai/ai.route.js";
import { workspaceAnalyticsRouter } from "./modules/analytics/analytics.route.js";
import { authRouter } from "./modules/auth/auth.route.js";
import { workspaceAutomationsRouter } from "./modules/automations/automations.route.js";
import { workspaceCalendarRouter } from "./modules/calendar/calendar.route.js";
import { healthRouter } from "./modules/health/health.route.js";
import { workspaceInboxRouter } from "./modules/inbox/inbox.route.js";
import { googleDriveIntegrationRouter, workspaceMediaRouter } from "./modules/media/media.route.js";
import { workspaceNotificationsRouter } from "./modules/notifications/notifications.route.js";
import { workspacePostsRouter } from "./modules/posts/posts.route.js";
import { workspacePublishingRouter } from "./modules/publishing/publishing.route.js";
import {
  socialOAuthCallbackRouter,
  workspaceSocialAccountsRouter,
} from "./modules/social-accounts/socialAccounts.route.js";
import { workspacesRouter } from "./modules/workspaces/workspaces.route.js";

export function createApp(): express.Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(requestContextMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  const allowedOrigins = new Set([env.CLIENT_URL]);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
    }),
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(sanitizeRequestInputs);
  app.use(
    pinoHttp({
      logger,
      customProps: (req) => ({ requestId: req.requestId }),
    }),
  );

  const apiV1 = Router();
  apiV1.use("/health", healthRouter);
  apiV1.use("/auth", authRouter);
  apiV1.use("/workspaces", workspacesRouter);
  apiV1.use("/workspaces/:workspaceId/media", workspaceMediaRouter);
  apiV1.use("/workspaces/:workspaceId/ai", workspaceAiRouter);
  apiV1.use("/workspaces/:workspaceId/posts", workspacePostsRouter);
  apiV1.use("/workspaces/:workspaceId/publishing", workspacePublishingRouter);
  apiV1.use("/workspaces/:workspaceId/calendar", workspaceCalendarRouter);
  apiV1.use("/workspaces/:workspaceId/notifications", workspaceNotificationsRouter);
  apiV1.use("/workspaces/:workspaceId/analytics", workspaceAnalyticsRouter);
  apiV1.use("/workspaces/:workspaceId/inbox", workspaceInboxRouter);
  apiV1.use("/workspaces/:workspaceId/automations", workspaceAutomationsRouter);
  apiV1.use("/workspaces/:workspaceId/social-accounts", workspaceSocialAccountsRouter);
  apiV1.use("/integrations/google-drive", googleDriveIntegrationRouter);
  apiV1.use("/integrations", socialOAuthCallbackRouter);

  app.use("/api/v1", apiV1);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
