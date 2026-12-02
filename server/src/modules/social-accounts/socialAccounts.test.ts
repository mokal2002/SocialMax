import { SocialAccountSummarySchema } from "@socialmax/shared";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { OAuthStateModel } from "../../models/OAuthState.js";
import { SessionModel } from "../../models/Session.js";
import { SocialAccountModel } from "../../models/SocialAccount.js";
import { SocialCredentialModel } from "../../models/SocialCredential.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";
import { MetaSocialProvider } from "../../providers/social/metaProvider.js";
import { generateOpaqueToken } from "../../utils/crypto.js";
import { decryptSecret } from "../../utils/tokenEncryption.js";
import { completeSocialOAuthCallback } from "./socialAccounts.service.js";

describe("Phase 8: Social Account OAuth, Encryption, and Capability Registry", () => {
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
      SocialAccountModel.deleteMany({}),
      SocialCredentialModel.deleteMany({}),
      OAuthStateModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("exchanges Meta OAuth code, encrypts credentials separately, and never leaks tokens in API responses", async () => {
    const alice = request.agent(app);
    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice",
      email: "alice@social.test",
      password: "Password123!",
      workspaceName: "Alice Social",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const aliceUserId = aliceReg.body.user.id as string;
    const aliceCsrf = aliceReg.body.csrfToken as string;

    const state = generateOpaqueToken(16);
    await OAuthStateModel.create({
      state,
      provider: "meta",
      workspaceId: wsId,
      userId: aliceUserId,
      expiresAt: new Date(Date.now() + 60_000),
    });

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/oauth/access_token")) {
        return new Response(JSON.stringify({ access_token: "meta_user_token", expires_in: 3600 }), {
          status: 200,
        });
      }
      return new Response(
        JSON.stringify({
          data: [
            {
              id: "fb_page_1",
              name: "Acme Page",
              access_token: "meta_page_secret_token",
              instagram_business_account: {
                id: "ig_biz_1",
                username: "acme_ig",
                name: "Acme IG",
              },
            },
          ],
        }),
        { status: 200 },
      );
    });

    const metaAdapter = new MetaSocialProvider(mockFetch as typeof fetch);
    const result = await completeSocialOAuthCallback("meta", "oauth_code_123", state, {
      meta: metaAdapter,
    });
    expect(result.connectedCount).toBe(2);

    // Credentials are encrypted at rest
    const creds = await SocialCredentialModel.find({ workspaceId: wsId });
    expect(creds).toHaveLength(2);
    expect(creds[0]?.encryptedAccessToken).not.toContain("meta_page_secret_token");
    expect(decryptSecret(creds[0]!.encryptedAccessToken)).toBe("meta_page_secret_token");

    // API response returns accounts + capabilities without any token fields
    const listRes = await alice.get(`/api/v1/workspaces/${wsId}/social-accounts`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.accounts).toHaveLength(2);
    const serialized = JSON.stringify(listRes.body);
    expect(serialized).not.toContain("meta_page_secret_token");
    expect(serialized).not.toContain("encryptedAccessToken");

    const parsedAccount = SocialAccountSummarySchema.parse(listRes.body.accounts[0]);
    expect(parsedAccount.connectionStatus).toBe("connected");

    // Unconfigured provider returns helpful 400 error on connect-url
    const unconfiguredRes = await alice
      .post(`/api/v1/workspaces/${wsId}/social-accounts/linkedin/connect-url`)
      .set("X-CSRF-Token", aliceCsrf);
    expect(unconfiguredRes.status).toBe(400);
    expect(unconfiguredRes.body.error.code).toBe("SOCIAL_PROVIDER_NOT_CONFIGURED");

    // Disconnect removes both account and credential
    const delRes = await alice
      .delete(`/api/v1/workspaces/${wsId}/social-accounts/${parsedAccount.id}`)
      .set("X-CSRF-Token", aliceCsrf);
    expect(delRes.status).toBe(200);

    const remainingAccounts = await SocialAccountModel.find({ workspaceId: wsId });
    const remainingCreds = await SocialCredentialModel.find({ workspaceId: wsId });
    expect(remainingAccounts).toHaveLength(1);
    expect(remainingCreds).toHaveLength(1);
  });
});
