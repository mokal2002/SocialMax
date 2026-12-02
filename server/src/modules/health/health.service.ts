import type { HealthResponse } from "@socialmax/shared";
import { getMongoHealthStatus } from "../../config/database.js";
import { env } from "../../config/env.js";
import { getQueueHealthStatus } from "../../config/queue.js";

const APP_VERSION = "0.1.0";

export async function getSystemHealth(): Promise<HealthResponse> {
  const mongodb = getMongoHealthStatus();
  const queue = await getQueueHealthStatus();
  const isHealthy = mongodb.status === "connected";

  return {
    status: isHealthy ? "ok" : "degraded",
    service: "socialmax-api",
    version: APP_VERSION,
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    demoModeEnabled: env.ENABLE_DEMO_MODE,
    dependencies: {
      mongodb,
      queue,
    },
  };
}
