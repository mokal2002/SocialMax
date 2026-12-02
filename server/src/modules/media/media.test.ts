import { MediaAssetSummarySchema } from "@socialmax/shared";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { MediaAssetModel } from "../../models/MediaAsset.js";
import { SessionModel } from "../../models/Session.js";
import { StorageConnectionModel } from "../../models/StorageConnection.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";
import { GoogleDriveStorageProvider } from "../../providers/storage/googleDriveProvider.js";
import { validateUploadedMediaFile } from "../../utils/fileSafety.js";
import { decryptSecret, encryptSecret } from "../../utils/tokenEncryption.js";

const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe("Phase 4: Token Encryption, File Safety, Google Drive Provider, and Media API", () => {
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
      MediaAssetModel.deleteMany({}),
      StorageConnectionModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("encrypts and decrypts OAuth tokens using AES-256-GCM", () => {
    const encrypted = encryptSecret(
      "ya29.secret_access_token",
      "test_secret_key_32_bytes_minimum!",
    );
    expect(encrypted).not.toContain("ya29.secret_access_token");
    const decrypted = decryptSecret(encrypted, "test_secret_key_32_bytes_minimum!");
    expect(decrypted).toBe("ya29.secret_access_token");
  });

  it("validates magic bytes and rejects spoofed MIME types", async () => {
    const valid = await validateUploadedMediaFile({
      originalname: "../../evil/photo.png",
      mimetype: "image/png",
      size: VALID_PNG_BUFFER.length,
      buffer: VALID_PNG_BUFFER,
    });
    expect(valid.safeDisplayName).toBe("photo.png");
    expect(valid.randomStorageName).toMatch(/^[0-9a-f-]+\.png$/);

    await expect(
      validateUploadedMediaFile({
        originalname: "fake.png",
        mimetype: "image/png",
        size: 16,
        buffer: Buffer.from("not-really-a-png-file"),
      }),
    ).rejects.toThrow("File contents do not match the declared MIME type.");
  });

  it("uses multipart for small Drive uploads, resumable for >=5MB, and keeps files private", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("uploadType=multipart")) {
        return new Response(
          JSON.stringify({
            id: "drive_file_1",
            name: "small.png",
            mimeType: "image/png",
            size: "16",
          }),
          { status: 200 },
        );
      }
      if (url.includes("uploadType=resumable")) {
        return new Response(null, {
          status: 200,
          headers: { location: "https://www.googleapis.com/upload/session/123" },
        });
      }
      if (url === "https://www.googleapis.com/upload/session/123" && init?.method === "PUT") {
        return new Response(
          JSON.stringify({
            id: "drive_file_large",
            name: "large.mp4",
            mimeType: "video/mp4",
            size: String(5 * 1024 * 1024),
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ files: [] }), { status: 200 });
    });

    const provider = new GoogleDriveStorageProvider("mock_access_token", fetchMock as typeof fetch);

    const small = await provider.upload({
      workspaceId: "ws1",
      buffer: VALID_PNG_BUFFER,
      fileName: "small.png",
      mimeType: "image/png",
      folderId: "folder_1",
    });
    expect(small.providerFileId).toBe("drive_file_1");
    expect(small.deliveryUrl).toBeNull();
    expect(await provider.getDeliveryUrl("drive_file_1")).toBeNull();

    const bigBuffer = Buffer.alloc(5 * 1024 * 1024, 0);
    const large = await provider.upload({
      workspaceId: "ws1",
      buffer: bigBuffer,
      fileName: "large.mp4",
      mimeType: "video/mp4",
    });
    expect(large.providerFileId).toBe("drive_file_large");
  });

  it("enforces workspace isolation and RBAC on media upload, list, and delete", async () => {
    const alice = request.agent(app);
    const bob = request.agent(app);

    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice",
      email: "alice@media.test",
      password: "Password123!",
      workspaceName: "Alice Media",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const aliceCsrf = aliceReg.body.csrfToken as string;

    const bobReg = await bob.post("/api/v1/auth/register").send({
      name: "Bob",
      email: "bob@media.test",
      password: "Password123!",
      workspaceName: "Bob Media",
    });
    const bobCsrf = bobReg.body.csrfToken as string;

    // Upload valid PNG as Alice
    const uploadRes = await alice
      .post(`/api/v1/workspaces/${wsId}/media/upload`)
      .set("X-CSRF-Token", aliceCsrf)
      .attach("file", VALID_PNG_BUFFER, { filename: "banner.png", contentType: "image/png" });

    expect(uploadRes.status).toBe(201);
    const asset = MediaAssetSummarySchema.parse(uploadRes.body.asset);
    expect(asset.provider).toBe("local_demo");
    expect(asset.isPrivate).toBe(true);

    // Bob cannot list or delete Alice's workspace media
    const bobList = await bob.get(`/api/v1/workspaces/${wsId}/media`);
    expect(bobList.status).toBe(403);

    const bobDelete = await bob
      .delete(`/api/v1/workspaces/${wsId}/media/${asset.id}`)
      .set("X-CSRF-Token", bobCsrf);
    expect(bobDelete.status).toBe(403);

    // Alice invites Bob as viewer -> can list, cannot upload or delete
    await alice
      .post(`/api/v1/workspaces/${wsId}/members`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ email: "bob@media.test", role: "viewer" });

    const viewerList = await bob.get(`/api/v1/workspaces/${wsId}/media`);
    expect(viewerList.status).toBe(200);
    expect(viewerList.body.assets).toHaveLength(1);

    const viewerUpload = await bob
      .post(`/api/v1/workspaces/${wsId}/media/upload`)
      .set("X-CSRF-Token", bobCsrf)
      .attach("file", VALID_PNG_BUFFER, { filename: "x.png", contentType: "image/png" });
    expect(viewerUpload.status).toBe(403);

    // Check Drive status
    const driveStatus = await alice.get(`/api/v1/workspaces/${wsId}/media/drive/status`);
    expect(driveStatus.status).toBe(200);
    expect(driveStatus.body.drive.configured).toBe(false);
    expect(driveStatus.body.drive.requestedScopes).toContain(
      "https://www.googleapis.com/auth/drive.file",
    );

    // Owner deletes asset
    const delRes = await alice
      .delete(`/api/v1/workspaces/${wsId}/media/${asset.id}`)
      .set("X-CSRF-Token", aliceCsrf);
    expect(delRes.status).toBe(200);

    const afterDel = await alice.get(`/api/v1/workspaces/${wsId}/media`);
    expect(afterDel.body.assets).toHaveLength(0);
  });
});
