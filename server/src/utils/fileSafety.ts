import crypto from "node:crypto";
import path from "node:path";
import { AppError } from "../middleware/errorHandler.js";

export const MAX_MEDIA_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_MEDIA_MIME_TYPES = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
  "video/mp4": [".mp4"],
  "video/quicktime": [".mov"],
} as const;

export type AllowedMimeType = keyof typeof ALLOWED_MEDIA_MIME_TYPES;

export interface MalwareScanResult {
  clean: boolean;
  engine: string;
  threatName?: string;
}

export interface MalwareScanner {
  scanBuffer(buffer: Buffer, mimeType: string): Promise<MalwareScanResult>;
}

/**
 * Default no-op malware scanner extension point.
 * Replace with a ClamAV daemon or cloud AV scanner in production deployments.
 */
export class NoopMalwareScanner implements MalwareScanner {
  async scanBuffer(_buffer: Buffer, _mimeType: string): Promise<MalwareScanResult> {
    return { clean: true, engine: "noop-extension-point" };
  }
}

export function verifyMagicBytes(buffer: Buffer, mimeType: AllowedMimeType): boolean {
  if (buffer.length < 12) {
    return false;
  }

  switch (mimeType) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/gif": {
      const header = buffer.subarray(0, 6).toString("ascii");
      return header === "GIF87a" || header === "GIF89a";
    }
    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "video/mp4":
    case "video/quicktime":
      return buffer.subarray(4, 8).toString("ascii") === "ftyp";
    default:
      return false;
  }
}

export function sanitizeDisplayFilename(originalName: string, mimeType: AllowedMimeType): string {
  const base = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, "_");
  const allowedExts = ALLOWED_MEDIA_MIME_TYPES[mimeType] as readonly string[];
  const ext = path.extname(base).toLowerCase();
  const safeExt = allowedExts.includes(ext) ? ext : allowedExts[0]!;
  const stem = path.basename(base, path.extname(base)).slice(0, 64) || "media";
  return `${stem}${safeExt}`;
}

export function generateRandomStorageName(mimeType: AllowedMimeType): string {
  const ext = ALLOWED_MEDIA_MIME_TYPES[mimeType][0];
  return `${crypto.randomUUID()}${ext}`;
}

export async function validateUploadedMediaFile(
  file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
  scanner: MalwareScanner = new NoopMalwareScanner(),
): Promise<{
  mimeType: AllowedMimeType;
  safeDisplayName: string;
  randomStorageName: string;
}> {
  if (!(file.mimetype in ALLOWED_MEDIA_MIME_TYPES)) {
    throw new AppError(
      400,
      "UNSUPPORTED_MEDIA_TYPE",
      `Unsupported file type: ${file.mimetype}. Allowed: JPEG, PNG, WebP, GIF, MP4, MOV.`,
    );
  }

  const mimeType = file.mimetype as AllowedMimeType;

  if (file.size <= 0 || file.size > MAX_MEDIA_UPLOAD_BYTES) {
    throw new AppError(
      400,
      "INVALID_FILE_SIZE",
      `File size must be between 1 byte and ${MAX_MEDIA_UPLOAD_BYTES / (1024 * 1024)} MB.`,
    );
  }

  if (!verifyMagicBytes(file.buffer, mimeType)) {
    throw new AppError(
      400,
      "FILE_SIGNATURE_MISMATCH",
      "File contents do not match the declared MIME type.",
    );
  }

  const scan = await scanner.scanBuffer(file.buffer, mimeType);
  if (!scan.clean) {
    throw new AppError(
      400,
      "MALWARE_DETECTED",
      `File rejected by security scanner (${scan.threatName ?? "unknown threat"}).`,
    );
  }

  return {
    mimeType,
    safeDisplayName: sanitizeDisplayFilename(file.originalname, mimeType),
    randomStorageName: generateRandomStorageName(mimeType),
  };
}
