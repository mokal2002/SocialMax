import { Redis } from "ioredis";
import { env } from "./env.js";

export interface QueueHealthStatus {
  mode: "bullmq_redis" | "dev_fallback" | "unconfigured";
  status: "connected" | "disconnected" | "fallback";
  durable: boolean;
  message: string;
}

export async function getQueueHealthStatus(
  redisUrl: string = env.REDIS_URL,
  devFallback: boolean = env.ENABLE_DEV_QUEUE_FALLBACK,
): Promise<QueueHealthStatus> {
  if (!redisUrl) {
    if (devFallback && env.NODE_ENV !== "production") {
      return {
        mode: "dev_fallback",
        status: "fallback",
        durable: false,
        message:
          "REDIS_URL is not set. Using non-durable local development fallback; scheduled jobs will not persist across restarts.",
      };
    }
    return {
      mode: "unconfigured",
      status: "disconnected",
      durable: false,
      message: "REDIS_URL is not configured. Background queue durability requires Redis + BullMQ.",
    };
  }

  const client = new Redis(redisUrl, {
    lazyConnect: true,
    connectTimeout: 800,
    maxRetriesPerRequest: 0,
    retryStrategy: () => null,
    enableOfflineQueue: false,
  });

  client.on("error", () => {
    // Handled via ping/connect catch below.
  });

  try {
    await client.connect();
    const pong = await client.ping();
    await client.quit();
    if (pong === "PONG") {
      return {
        mode: "bullmq_redis",
        status: "connected",
        durable: true,
        message: "Connected to Redis for durable BullMQ background job processing.",
      };
    }
  } catch {
    client.disconnect();
  }

  if (devFallback && env.NODE_ENV !== "production") {
    return {
      mode: "dev_fallback",
      status: "fallback",
      durable: false,
      message:
        "Redis is unreachable. Using non-durable local development fallback; scheduled jobs will not survive restarts.",
    };
  }

  return {
    mode: "bullmq_redis",
    status: "disconnected",
    durable: false,
    message: "Redis is unreachable. Start Redis to enable durable BullMQ scheduling.",
  };
}
