import { describe, expect, it } from "vitest";
import { HealthResponseSchema, POST_STATUSES, SOCIAL_PROVIDERS, WORKSPACE_ROLES } from "./index.js";

describe("shared domain constants and schemas", () => {
  it("defines expected workspace roles and post lifecycle states", () => {
    expect(WORKSPACE_ROLES).toEqual(["owner", "admin", "editor", "viewer"]);
    expect(POST_STATUSES).toContain("awaiting_approval");
    expect(POST_STATUSES).toContain("partially_published");
    expect(SOCIAL_PROVIDERS).toContain("instagram");
    expect(SOCIAL_PROVIDERS).toContain("facebook_page");
  });

  it("validates a health response payload", () => {
    const parsed = HealthResponseSchema.parse({
      status: "ok",
      service: "socialmax-api",
      version: "0.1.0",
      environment: "test",
      timestamp: new Date().toISOString(),
      uptimeSeconds: 12,
      demoModeEnabled: true,
      dependencies: {
        mongodb: { status: "connected", readyState: 1 },
        queue: {
          mode: "dev_fallback",
          status: "fallback",
          durable: false,
          message: "Redis not configured; running in local non-durable fallback mode.",
        },
      },
    });

    expect(parsed.dependencies.queue.durable).toBe(false);
  });
});
