import { Router } from "express";
import { getHealthHandler, getReadinessHandler } from "./health.controller.js";

export const healthRouter = Router();

healthRouter.get("/", getHealthHandler);
healthRouter.get("/ready", getReadinessHandler);
