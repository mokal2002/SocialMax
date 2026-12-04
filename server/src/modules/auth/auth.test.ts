import { AuthSessionResponseSchema } from "@socialmax/shared";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { AuditLogModel } from "../../models/AuditLog.js";
import { SessionModel } from "../../models/Session.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";

describe("Authentication and Workspace Tenancy API", () => {
  const app = createApp();
  let mongoServer: MongoMemoryServer | undefined;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());
  }, 60000);

  beforeEach(async () => {
    await Promise.all([
      UserModel.deleteMany({}),
      SessionModel.deleteMany({}),
      WorkspaceModel.deleteMany({}),
      WorkspaceMemberModel.deleteMany({}),
      AuditLogModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("registers, fetches /me, logs out, and logs back in with HTTP-only cookie + CSRF", async () => {
    const agent = request.agent(app);

    const registerRes = await agent.post("/api/v1/auth/register").send({
      name: "Alice Founder",
      email: "alice@socialmax.test",
      password: "StrongPassword123!",
      workspaceName: "Acme Social",
    });

    expect(registerRes.status).toBe(201);
    const parsed = AuthSessionResponseSchema.parse(registerRes.body);
    expect(parsed.user.email).toBe("alice@socialmax.test");
    expect(parsed.workspaces).toHaveLength(1);
    expect(parsed.workspaces[0]?.name).toBe("Acme Social");
    expect(parsed.workspaces[0]?.role).toBe("owner");
    expect(registerRes.headers["set-cookie"]?.[0]).toContain("HttpOnly");

    const meRes = await agent.get("/api/v1/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("alice@socialmax.test");

    // Mutating request without CSRF token must fail
    const badLogout = await agent.post("/api/v1/auth/logout");
    expect(badLogout.status).toBe(403);
    expect(badLogout.body.error.code).toBe("CSRF_INVALID");

    // Logout with valid CSRF token
    const logoutRes = await agent.post("/api/v1/auth/logout").set("X-CSRF-Token", parsed.csrfToken);
    expect(logoutRes.status).toBe(200);

    // Session is revoked
    const afterLogoutMe = await agent.get("/api/v1/auth/me");
    expect(afterLogoutMe.status).toBe(401);

    // Wrong password rejected
    const badLogin = await agent.post("/api/v1/auth/login").send({
      email: "alice@socialmax.test",
      password: "WrongPassword!",
    });
    expect(badLogin.status).toBe(401);

    // Valid login succeeds
    const loginRes = await agent.post("/api/v1/auth/login").send({
      email: "alice@socialmax.test",
      password: "StrongPassword123!",
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.name).toBe("Alice Founder");
  });

  it("enforces strict workspace isolation and RBAC roles across users", async () => {
    const aliceAgent = request.agent(app);
    const bobAgent = request.agent(app);

    const aliceReg = await aliceAgent.post("/api/v1/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password123!",
      workspaceName: "Alice Studio",
    });
    const aliceWorkspaceId = aliceReg.body.workspaces[0].id as string;
    const aliceCsrf = aliceReg.body.csrfToken as string;

    const bobReg = await bobAgent.post("/api/v1/auth/register").send({
      name: "Bob",
      email: "bob@example.com",
      password: "Password123!",
      workspaceName: "Bob Studio",
    });
    const bobCsrf = bobReg.body.csrfToken as string;

    // Bob cannot access Alice's workspace
    const unauthorizedGet = await bobAgent.get(`/api/v1/workspaces/${aliceWorkspaceId}`);
    expect(unauthorizedGet.status).toBe(403);
    expect(unauthorizedGet.body.error.code).toBe("FORBIDDEN");

    const unauthorizedPatch = await bobAgent
      .patch(`/api/v1/workspaces/${aliceWorkspaceId}`)
      .set("X-CSRF-Token", bobCsrf)
      .send({ name: "Hacked Workspace" });
    expect(unauthorizedPatch.status).toBe(403);

    // Alice invites Bob as viewer
    const inviteRes = await aliceAgent
      .post(`/api/v1/workspaces/${aliceWorkspaceId}/members`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ email: "bob@example.com", role: "viewer" });
    expect(inviteRes.status).toBe(201);
    const bobMemberId = inviteRes.body.member.id as string;

    // Bob can now read Alice's workspace, but cannot update it as a viewer
    const allowedGet = await bobAgent.get(`/api/v1/workspaces/${aliceWorkspaceId}`);
    expect(allowedGet.status).toBe(200);

    const viewerPatch = await bobAgent
      .patch(`/api/v1/workspaces/${aliceWorkspaceId}`)
      .set("X-CSRF-Token", bobCsrf)
      .send({ name: "Viewer Rename" });
    expect(viewerPatch.status).toBe(403);
    expect(viewerPatch.body.error.code).toBe("INSUFFICIENT_ROLE");

    // Alice promotes Bob to admin
    const promoteRes = await aliceAgent
      .patch(`/api/v1/workspaces/${aliceWorkspaceId}/members/${bobMemberId}`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ role: "admin" });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.member.role).toBe("admin");

    // Now Bob can update workspace settings
    const adminPatch = await bobAgent
      .patch(`/api/v1/workspaces/${aliceWorkspaceId}`)
      .set("X-CSRF-Token", bobCsrf)
      .send({ brandVoice: "Crisp, helpful, technical" });
    expect(adminPatch.status).toBe(200);
    expect(adminPatch.body.workspace.brandVoice).toBe("Crisp, helpful, technical");

    // Owner cannot be removed
    const membersRes = await aliceAgent.get(`/api/v1/workspaces/${aliceWorkspaceId}/members`);
    const ownerMember = membersRes.body.members.find((m: { role: string }) => m.role === "owner");
    const removeOwnerRes = await bobAgent
      .delete(`/api/v1/workspaces/${aliceWorkspaceId}/members/${ownerMember.id}`)
      .set("X-CSRF-Token", bobCsrf);
    expect(removeOwnerRes.status).toBe(400);
    expect(removeOwnerRes.body.error.code).toBe("CANNOT_REMOVE_OWNER");
  });

  it("never uses password as workspace name or slug, preserves custom names, and keeps login read-only", async () => {
    const agent = request.agent(app);
    const secretPassword = "@password2002";

    // Reject registration if workspaceName equals password (and do not leave orphaned user)
    const rejectedReg = await agent.post("/api/v1/auth/register").send({
      name: "Aniket Mokal",
      email: "aniket@example.com",
      password: secretPassword,
      workspaceName: secretPassword,
    });
    expect(rejectedReg.status).toBe(400);
    expect(rejectedReg.body.error.code).toBe("INVALID_WORKSPACE_NAME");
    expect(await UserModel.findOne({ email: "aniket@example.com" })).toBeNull();

    // Register without explicit workspaceName -> defaults to "<Display Name>'s Workspace"
    const defaultReg = await agent.post("/api/v1/auth/register").send({
      name: "Aniket Mokal",
      email: "aniket@example.com",
      password: secretPassword,
    });
    expect(defaultReg.status).toBe(201);
    expect(defaultReg.body.workspaces[0].name).toBe("Aniket Mokal's Workspace");
    expect(defaultReg.body.workspaces[0].slug).toMatch(/^aniket-mokal-s-workspace-/);
    expect(JSON.stringify(defaultReg.body)).not.toContain(secretPassword);
    expect(JSON.stringify(defaultReg.body)).not.toContain("passwordHash");

    const csrf = defaultReg.body.csrfToken as string;

    // Create a second custom workspace (verifies workspace switching & custom name preservation)
    const customWs = await agent
      .post("/api/v1/workspaces")
      .set("X-CSRF-Token", csrf)
      .send({ name: "Custom Brand Studio", timezone: "UTC" });
    expect(customWs.status).toBe(201);
    expect(customWs.body.workspace.name).toBe("Custom Brand Studio");

    // Login preserves both workspace names and never leaks password fields
    const loginRes = await agent.post("/api/v1/auth/login").send({
      email: "aniket@example.com",
      password: secretPassword,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.workspaces.map((w: { name: string }) => w.name)).toEqual([
      "Aniket Mokal's Workspace",
      "Custom Brand Studio",
    ]);
    expect(JSON.stringify(loginRes.body)).not.toContain(secretPassword);
    expect(JSON.stringify(loginRes.body)).not.toContain("passwordHash");
  });
});
