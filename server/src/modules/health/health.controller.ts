import type { NextFunction, Request, Response } from "express";
import { getSystemHealth } from "./health.service.js";

export async function getHealthHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const health = await getSystemHealth();
    res.status(200).json(health);
  } catch (error) {
    next(error);
  }
}

export async function getReadinessHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const health = await getSystemHealth();
    const statusCode = health.dependencies.mongodb.status === "connected" ? 200 : 503;
    res.status(statusCode).json(health);
  } catch (error) {
    next(error);
  }
}
