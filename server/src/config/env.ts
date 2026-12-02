import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const candidateEnvPaths = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "..", ".env"),
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

const booleanFromEnv = z
  .enum(["true", "false"])
  .optional()
  .transform((val) => val === "true");

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    CLIENT_URL: z.string().url().default("http://localhost:5173"),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    MONGODB_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/socialmax"),
    REDIS_URL: z.string().optional().default(""),
    ENABLE_DEV_QUEUE_FALLBACK: z
      .enum(["true", "false"])
      .optional()
      .default("true")
      .transform((val) => val === "true"),
    SESSION_SECRET: z.string().optional().default("dev_session_secret_change_me_at_least_32_chars"),
    TOKEN_ENCRYPTION_KEY: z.string().optional().default("dev_32_byte_encryption_key_change_me"),
    ENABLE_DEMO_MODE: booleanFromEnv.default("true" as unknown as never),
    GOOGLE_CLIENT_ID: z.string().optional().default(""),
    GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
    GOOGLE_REDIRECT_URI: z
      .string()
      .optional()
      .default("http://localhost:5000/api/v1/integrations/google-drive/callback"),
    GOOGLE_DRIVE_ROOT_FOLDER_ID: z.string().optional().default(""),
    GEMINI_API_KEY: z.string().optional().default(""),
    GEMINI_TEXT_MODEL: z.string().optional().default("gemini-3-flash-preview"),
    OPENAI_API_KEY: z.string().optional().default(""),
    OPENAI_TEXT_MODEL: z.string().optional().default("gpt-4o-mini"),
    AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(25000),
    META_APP_ID: z.string().optional().default(""),
    META_APP_SECRET: z.string().optional().default(""),
    META_REDIRECT_URI: z
      .string()
      .optional()
      .default("http://localhost:5000/api/v1/integrations/meta/callback"),
    LINKEDIN_CLIENT_ID: z.string().optional().default(""),
    LINKEDIN_CLIENT_SECRET: z.string().optional().default(""),
    LINKEDIN_REDIRECT_URI: z
      .string()
      .optional()
      .default("http://localhost:5000/api/v1/integrations/linkedin/callback"),
    GOOGLE_YOUTUBE_CLIENT_ID: z.string().optional().default(""),
    GOOGLE_YOUTUBE_CLIENT_SECRET: z.string().optional().default(""),
    YOUTUBE_REDIRECT_URI: z
      .string()
      .optional()
      .default("http://localhost:5000/api/v1/integrations/youtube/callback"),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production") {
      if (data.SESSION_SECRET.includes("change_me") || data.SESSION_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["SESSION_SECRET"],
          message:
            "SESSION_SECRET must be at least 32 characters and not a placeholder in production.",
        });
      }
      if (
        data.TOKEN_ENCRYPTION_KEY.includes("change_me") ||
        data.TOKEN_ENCRYPTION_KEY.length < 32
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["TOKEN_ENCRYPTION_KEY"],
          message:
            "TOKEN_ENCRYPTION_KEY must be at least 32 characters and not a placeholder in production.",
        });
      }
      if (data.ENABLE_DEV_QUEUE_FALLBACK) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["ENABLE_DEV_QUEUE_FALLBACK"],
          message: "ENABLE_DEV_QUEUE_FALLBACK cannot be enabled in production.",
        });
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse({
    ...raw,
    ENABLE_DEMO_MODE: raw.ENABLE_DEMO_MODE ?? "true",
  });
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}

export const env = parseEnv();
