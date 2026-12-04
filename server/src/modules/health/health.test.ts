import { HealthResponseSchema } from "@socialmax/shared";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";

describe("GET /api/v1/health", () => {
  const app = createApp();
  let mongoServer: MongoMemoryServer | undefined;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());
  }, 60000);

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("returns ok status and valid schema when MongoDB is connected", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");

    const parsed = HealthResponseSchema.parse(res.body);
    expect(parsed.status).toBe("ok");
    expect(parsed.dependencies.mongodb.status).toBe("connected");
    expect(["connected", "fallback"]).toContain(parsed.dependencies.queue.status);
  });

  it("returns 200 on /api/v1/health/ready when MongoDB is connected", async () => {
    const res = await request(app).get("/api/v1/health/ready");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("returns degraded status and 503 readiness when MongoDB is disconnected", async () => {
    await disconnectDatabase();
    const healthRes = await request(app).get("/api/v1/health");
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe("degraded");
    expect(healthRes.body.dependencies.mongodb.status).toBe("disconnected");

    const readyRes = await request(app).get("/api/v1/health/ready");
    expect(readyRes.status).toBe(503);
  });

  it("returns structured 404 error for unknown API routes", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
    expect(res.body.error.requestId).toBeTruthy();
  });
});
