import {
  LoginInputSchema,
  PasswordResetRequestSchema,
  RegisterInputSchema,
} from "@socialmax/shared";
import { Router } from "express";
import { authRateLimiter, requireAuth, requireCsrf } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
  requestPasswordResetHandler,
  verifyEmailExtensionHandler,
} from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", authRateLimiter, validateBody(RegisterInputSchema), registerHandler);
authRouter.post("/login", authRateLimiter, validateBody(LoginInputSchema), loginHandler);
authRouter.get("/me", requireAuth, meHandler);
authRouter.post("/logout", requireAuth, requireCsrf, logoutHandler);

// Extension points for email verification and password reset
authRouter.post(
  "/request-password-reset",
  authRateLimiter,
  validateBody(PasswordResetRequestSchema),
  requestPasswordResetHandler,
);
authRouter.post("/verify-email", requireAuth, requireCsrf, verifyEmailExtensionHandler);
