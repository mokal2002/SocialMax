import { describe, expect, it } from "vitest";
import { startWorker } from "./index.js";

describe("worker startup", () => {
  it("starts in non-durable dev fallback mode when REDIS_URL is empty and fallback is enabled", async () => {
    const handle = await startWorker({
      NODE_ENV: "test",
      REDIS_URL: "",
      ENABLE_DEV_QUEUE_FALLBACK: "true",
    });

    expect(handle.mode).toBe("dev_fallback");
    expect(handle.durable).toBe(false);
    await handle.close();
  });

  it("throws when REDIS_URL is missing and fallback is disabled", async () => {
    await expect(
      startWorker({
        NODE_ENV: "production",
        REDIS_URL: "",
        ENABLE_DEV_QUEUE_FALLBACK: "false",
      }),
    ).rejects.toThrow("REDIS_URL is required");
  });
});
