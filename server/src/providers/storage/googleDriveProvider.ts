import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import type {
  StorageListItem,
  StorageProvider,
  StorageUploadInput,
  StorageUploadResult,
} from "./storageProvider.js";

export const GOOGLE_DRIVE_SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/userinfo.email",
] as const;

const RESUMABLE_THRESHOLD_BYTES = 5 * 1024 * 1024;

export interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
  token_type: string;
}

export interface GoogleDriveOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

function defaultGoogleDriveConfig(): GoogleDriveOAuthConfig {
  return {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: env.GOOGLE_REDIRECT_URI,
  };
}

export function isGoogleDriveConfigured(
  config: GoogleDriveOAuthConfig = defaultGoogleDriveConfig(),
): boolean {
  return Boolean(config.clientId && config.clientSecret && config.redirectUri);
}

export function buildGoogleDriveAuthUrl(
  state: string,
  config: GoogleDriveOAuthConfig = defaultGoogleDriveConfig(),
): string {
  if (!isGoogleDriveConfigured(config)) {
    throw new AppError(
      400,
      "GOOGLE_DRIVE_NOT_CONFIGURED",
      "Google Drive OAuth credentials are not configured. Configure them in Workspace Settings or .env.",
    );
  }

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: GOOGLE_DRIVE_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleDriveCode(
  code: string,
  fetchFn: typeof fetch = fetch,
  config: GoogleDriveOAuthConfig = defaultGoogleDriveConfig(),
): Promise<GoogleTokenResponse> {
  const body = new URLSearchParams({
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: config.redirectUri,
    grant_type: "authorization_code",
  });

  const res = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse & {
    error?: string;
    error_description?: string;
  };

  if (!res.ok || !data.access_token) {
    throw new AppError(
      400,
      "GOOGLE_OAUTH_EXCHANGE_FAILED",
      data.error_description ?? data.error ?? "Failed to exchange Google OAuth code.",
    );
  }

  return data;
}

export async function refreshGoogleDriveAccessToken(
  refreshToken: string,
  fetchFn: typeof fetch = fetch,
  config: GoogleDriveOAuthConfig = defaultGoogleDriveConfig(),
): Promise<GoogleTokenResponse> {
  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: "refresh_token",
  });

  const res = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse & {
    error?: string;
    error_description?: string;
  };

  if (!res.ok || !data.access_token) {
    const code = data.error === "invalid_grant" ? "GOOGLE_TOKEN_REVOKED" : "GOOGLE_REFRESH_FAILED";
    throw new AppError(
      401,
      code,
      data.error_description ?? "Google Drive access was revoked or expired. Please reconnect.",
    );
  }

  return data;
}

export async function fetchGoogleUserEmail(
  accessToken: string,
  fetchFn: typeof fetch = fetch,
): Promise<string | null> {
  const res = await fetchFn("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { email?: string };
  return data.email ?? null;
}

export async function findOrCreateDriveFolder(
  accessToken: string,
  folderName: string,
  parentId?: string | null,
  fetchFn: typeof fetch = fetch,
): Promise<{ id: string; name: string }> {
  const escapedName = folderName.replace(/'/g, "\\'");
  const queryParts = [
    `name = '${escapedName}'`,
    "mimeType = 'application/vnd.google-apps.folder'",
    "trashed = false",
  ];
  if (parentId) {
    queryParts.push(`'${parentId}' in parents`);
  }

  const listUrl = new URL("https://www.googleapis.com/drive/v3/files");
  listUrl.searchParams.set("q", queryParts.join(" and "));
  listUrl.searchParams.set("fields", "files(id,name)");
  listUrl.searchParams.set("pageSize", "1");

  const searchRes = await fetchFn(listUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (searchRes.ok) {
    const searchData = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
    if (searchData.files && searchData.files[0]) {
      return searchData.files[0];
    }
  }

  const createRes = await fetchFn("https://www.googleapis.com/drive/v3/files?fields=id,name", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: "application/vnd.google-apps.folder",
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });

  const created = (await createRes.json().catch(() => ({}))) as {
    id?: string;
    name?: string;
    error?: { message?: string };
  };

  if (!createRes.ok || !created.id) {
    throw new AppError(
      502,
      "GOOGLE_DRIVE_FOLDER_ERROR",
      created.error?.message ?? "Failed to create SocialMax folder in Google Drive.",
    );
  }

  return { id: created.id, name: created.name ?? folderName };
}

export class GoogleDriveStorageProvider implements StorageProvider {
  public readonly providerType = "google_drive" as const;
  private readonly accessToken: string;
  private readonly fetchFn: typeof fetch;

  constructor(accessToken: string, fetchFn: typeof fetch = fetch) {
    this.accessToken = accessToken;
    this.fetchFn = fetchFn;
  }

  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    if (input.buffer.length >= RESUMABLE_THRESHOLD_BYTES) {
      return this.resumableUpload(input);
    }
    return this.multipartUpload(input);
  }

  private async multipartUpload(input: StorageUploadInput): Promise<StorageUploadResult> {
    const boundary = `socialmax_${crypto.randomUUID()}`;
    const metadata = JSON.stringify({
      name: input.fileName,
      ...(input.folderId ? { parents: [input.folderId] } : {}),
    });

    const prefix = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${input.mimeType}\r\n\r\n`,
      "utf8",
    );
    const suffix = Buffer.from(`\r\n--${boundary}--`, "utf8");
    const body = Buffer.concat([prefix, input.buffer, suffix]);

    const res = await this.fetchFn(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,thumbnailLink",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": `multipart/related; boundary=${boundary}`,
        },
        body,
      },
    );

    return this.parseDriveFileResponse(res, input);
  }

  private async resumableUpload(input: StorageUploadInput): Promise<StorageUploadResult> {
    const initRes = await this.fetchFn(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size,thumbnailLink",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Type": input.mimeType,
          "X-Upload-Content-Length": String(input.buffer.length),
        },
        body: JSON.stringify({
          name: input.fileName,
          ...(input.folderId ? { parents: [input.folderId] } : {}),
        }),
      },
    );

    const sessionUri = initRes.headers.get("location");
    if (!initRes.ok || !sessionUri) {
      throw new AppError(
        502,
        "GOOGLE_DRIVE_UPLOAD_INIT_FAILED",
        "Failed to start resumable Drive upload.",
      );
    }

    const uploadRes = await this.fetchFn(sessionUri, {
      method: "PUT",
      headers: {
        "Content-Type": input.mimeType,
        "Content-Length": String(input.buffer.length),
      },
      body: new Uint8Array(input.buffer),
    });

    return this.parseDriveFileResponse(uploadRes, input);
  }

  private async parseDriveFileResponse(
    res: Response,
    input: StorageUploadInput,
  ): Promise<StorageUploadResult> {
    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      name?: string;
      mimeType?: string;
      size?: string;
      thumbnailLink?: string;
      error?: { message?: string; code?: number };
    };

    if (!res.ok || !data.id) {
      throw new AppError(
        res.status === 401 ? 401 : 502,
        "GOOGLE_DRIVE_UPLOAD_FAILED",
        data.error?.message ?? "Google Drive upload failed.",
      );
    }

    return {
      provider: "google_drive",
      providerFileId: data.id,
      name: data.name ?? input.fileName,
      mimeType: data.mimeType ?? input.mimeType,
      sizeBytes: data.size ? Number(data.size) : input.buffer.length,
      thumbnailUrl: data.thumbnailLink ?? null,
      // Drive files remain private by default; never expose as public CDN URL
      deliveryUrl: null,
      folderId: input.folderId ?? null,
    };
  }

  async list(folderId?: string | null, query?: string): Promise<StorageListItem[]> {
    const url = new URL("https://www.googleapis.com/drive/v3/files");
    const qParts = ["trashed = false", "mimeType != 'application/vnd.google-apps.folder'"];
    if (folderId) {
      qParts.push(`'${folderId}' in parents`);
    }
    if (query?.trim()) {
      const escaped = query.trim().replace(/'/g, "\\'");
      qParts.push(`name contains '${escaped}'`);
    }
    url.searchParams.set("q", qParts.join(" and "));
    url.searchParams.set("fields", "files(id,name,mimeType,size,thumbnailLink)");
    url.searchParams.set("pageSize", "50");

    const res = await this.fetchFn(url, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });

    if (!res.ok) {
      throw new AppError(
        res.status === 401 ? 401 : 502,
        "GOOGLE_DRIVE_LIST_FAILED",
        "Failed to list files from Google Drive.",
      );
    }

    const data = (await res.json()) as {
      files?: Array<{
        id: string;
        name: string;
        mimeType: string;
        size?: string;
        thumbnailLink?: string;
      }>;
    };

    return (data.files ?? []).map((f) => ({
      providerFileId: f.id,
      name: f.name,
      mimeType: f.mimeType,
      sizeBytes: f.size ? Number(f.size) : 0,
      thumbnailUrl: f.thumbnailLink ?? null,
    }));
  }

  async delete(providerFileId: string): Promise<void> {
    const res = await this.fetchFn(`https://www.googleapis.com/drive/v3/files/${providerFileId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });

    if (!res.ok && res.status !== 404) {
      throw new AppError(
        502,
        "GOOGLE_DRIVE_DELETE_FAILED",
        "Failed to delete file from Google Drive.",
      );
    }
  }

  async getDeliveryUrl(): Promise<string | null> {
    // Private Drive files are not public URLs; use Cloudinary/S3 delivery adapter when public URLs are required.
    return null;
  }
}
