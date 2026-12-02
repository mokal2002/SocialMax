import fs from "node:fs";
import path from "node:path";
import { Worker } from "bullmq";
import dotenv from "dotenv";
import { Redis } from "ioredis";
import pino from "pino";
import { z } from "zod";

const candidateEnvPaths = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "..", ".env"),
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

const workerEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  REDIS_URL: z.string().optional().default(""),
  ENABLE_DEV_QUEUE_FALLBACK: z
    .enum(["true", "false"])
    .optional()
    .default("true")
    .transform((v) => v === "true"),
});

export const WORKER_QUEUE_NAME = "socialmax-publishing";

export interface WorkerBootResult {
  mode: "bullmq_redis" | "dev_fallback";
  durable: boolean;
  close: () => Promise<void>;
}

export async function startWorker(
  rawEnv: NodeJS.ProcessEnv = process.env,
): Promise<WorkerBootResult> {
  const config = workerEnvSchema.parse(rawEnv);
  const logger = pino({
    level: config.NODE_ENV === "test" ? "silent" : config.LOG_LEVEL,
    base: { service: "socialmax-worker", env: config.NODE_ENV },
  });

  if (config.REDIS_URL) {
    const connection = new Redis(config.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: null,
      connectTimeout: 1000,
      retryStrategy: () => null,
    });
    connection.on("error", () => {
      // Handled below during startup probe.
    });

    try {
      await connection.connect();
      await connection.ping();

      const worker = new Worker(
        WORKER_QUEUE_NAME,
        async (job) => {
          logger.info({ jobId: job.id, name: job.name }, "Processed worker job");
          return { acknowledgedAt: new Date().toISOString() };
        },
        { connection },
      );

      logger.info({ queue: WORKER_QUEUE_NAME }, "BullMQ worker connected to Redis");
      return {
        mode: "bullmq_redis",
        durable: true,
        close: async () => {
          await worker.close();
          await connection.quit();
        },
      };
    } catch (error) {
      connection.disconnect();
      if (!config.ENABLE_DEV_QUEUE_FALLBACK || config.NODE_ENV === "production") {
        throw error;
      }
      logger.warn("Redis unavailable; starting worker in non-durable development fallback mode");
    }
  } else if (!config.ENABLE_DEV_QUEUE_FALLBACK || config.NODE_ENV === "production") {
    throw new Error("REDIS_URL is required when ENABLE_DEV_QUEUE_FALLBACK is disabled.");
  }

  logger.warn(
    { durable: false },
    "Worker running in LOCAL DEV FALLBACK mode (no Redis). Scheduled jobs are NOT durable.",
  );

  const heartbeat = setInterval(() => {
    logger.debug("Worker dev-fallback idle heartbeat");
  }, 60_000);

  return {
    mode: "dev_fallback",
    durable: false,
    close: async () => {
      clearInterval(heartbeat);
    },
  };
}

const isEntryPoint =
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (isEntryPoint) {
  startWorker()
    .then((handle) => {
      const shutdown = async () => {
        await handle.close();
        process.exit(0);
      };
      process.on("SIGINT", () => void shutdown());
      process.on("SIGTERM", () => void shutdown());
    })
    .catch((err) => {
      console.error("Failed to start SocialMax worker:", err);
      process.exit(1);
    });
}
