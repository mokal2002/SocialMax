import type { StorageProviderType } from "@socialmax/shared";

export interface StorageUploadInput {
  workspaceId: string;
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  folderId?: string | null;
}

export interface StorageUploadResult {
  provider: StorageProviderType;
  providerFileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  thumbnailUrl: string | null;
  deliveryUrl: string | null;
  folderId: string | null;
}

export interface StorageListItem {
  providerFileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  thumbnailUrl: string | null;
}

export interface StorageProvider {
  readonly providerType: StorageProviderType;
  upload(input: StorageUploadInput): Promise<StorageUploadResult>;
  list(folderId?: string | null, query?: string): Promise<StorageListItem[]>;
  delete(providerFileId: string): Promise<void>;
  getDeliveryUrl(providerFileId: string): Promise<string | null>;
}
