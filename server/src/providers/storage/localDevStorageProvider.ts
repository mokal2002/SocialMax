import fs from "node:fs/promises";
import path from "node:path";
import type {
  StorageListItem,
  StorageProvider,
  StorageUploadInput,
  StorageUploadResult,
} from "./storageProvider.js";

const DEFAULT_LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), "uploads");

export class LocalDevStorageProvider implements StorageProvider {
  public readonly providerType = "local_demo" as const;
  private readonly baseDir: string;

  constructor(baseDir: string = DEFAULT_LOCAL_UPLOADS_DIR) {
    this.baseDir = baseDir;
  }

  private resolveSafePath(workspaceId: string, fileName: string): string {
    const safeWorkspace = workspaceId.replace(/[^a-zA-Z0-9_-]/g, "");
    const safeName = path.basename(fileName);
    return path.join(this.baseDir, safeWorkspace, safeName);
  }

  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    const targetPath = this.resolveSafePath(input.workspaceId, input.fileName);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, input.buffer);

    return {
      provider: "local_demo",
      providerFileId: `${input.workspaceId}/${path.basename(input.fileName)}`,
      name: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.length,
      thumbnailUrl: null,
      deliveryUrl: null,
      folderId: input.folderId ?? null,
    };
  }

  async list(): Promise<StorageListItem[]> {
    return [];
  }

  async delete(providerFileId: string): Promise<void> {
    const [workspacePart, filePart] = providerFileId.split("/");
    if (!workspacePart || !filePart) return;
    const targetPath = this.resolveSafePath(workspacePart, filePart);
    await fs.unlink(targetPath).catch(() => undefined);
  }

  async getDeliveryUrl(): Promise<string | null> {
    return null;
  }
}
