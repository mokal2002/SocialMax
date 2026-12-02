import { CreateAutomationInputSchema, type CreateAutomationInput } from "@socialmax/shared";
import { Router } from "express";
import { requireAuth, requireCsrf, requireWorkspaceRole } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  createWorkspaceAutomation,
  deleteWorkspaceAutomation,
  listWorkspaceAutomations,
  runAutomationNow,
  setAutomationEnabled,
} from "./automations.service.js";

export const workspaceAutomationsRouter = Router({ mergeParams: true });

workspaceAutomationsRouter.use(requireAuth);

workspaceAutomationsRouter.get(
  "/",
  requireWorkspaceRole(["owner", "admin", "editor", "viewer"]),
  async (req, res, next) => {
    try {
      const result = await listWorkspaceAutomations(String(req.params.workspaceId));
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

workspaceAutomationsRouter.post(
  "/",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  validateBody(CreateAutomationInputSchema),
  async (req, res, next) => {
    try {
      const automation = await createWorkspaceAutomation(
        String(req.params.workspaceId),
        String(req.auth!.user._id),
        req.workspaceMembership!.role,
        req.body as CreateAutomationInput,
      );
      res.status(201).json({ automation });
    } catch (err) {
      next(err);
    }
  },
);

workspaceAutomationsRouter.post(
  "/:automationId/pause",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  async (req, res, next) => {
    try {
      const automation = await setAutomationEnabled(
        String(req.params.workspaceId),
        String(req.params.automationId),
        String(req.auth!.user._id),
        false,
      );
      res.status(200).json({ automation });
    } catch (err) {
      next(err);
    }
  },
);

workspaceAutomationsRouter.post(
  "/:automationId/resume",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  async (req, res, next) => {
    try {
      const automation = await setAutomationEnabled(
        String(req.params.workspaceId),
        String(req.params.automationId),
        String(req.auth!.user._id),
        true,
      );
      res.status(200).json({ automation });
    } catch (err) {
      next(err);
    }
  },
);

workspaceAutomationsRouter.post(
  "/:automationId/run-now",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin", "editor"]),
  async (req, res, next) => {
    try {
      const run = await runAutomationNow(
        String(req.params.workspaceId),
        String(req.params.automationId),
        String(req.auth!.user._id),
      );
      res.status(200).json({ run });
    } catch (err) {
      next(err);
    }
  },
);

workspaceAutomationsRouter.delete(
  "/:automationId",
  requireCsrf,
  requireWorkspaceRole(["owner", "admin"]),
  async (req, res, next) => {
    try {
      await deleteWorkspaceAutomation(
        String(req.params.workspaceId),
        String(req.params.automationId),
        String(req.auth!.user._id),
      );
      res.status(200).json({ deleted: true });
    } catch (err) {
      next(err);
    }
  },
);
