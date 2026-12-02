import { z } from "zod";

export const ServiceStateSchema = z.enum(["connected", "disconnected", "disabled", "fallback"]);
export type ServiceState = z.infer<typeof ServiceStateSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.literal("socialmax-api"),
  version: z.string(),
  environment: z.enum(["development", "test", "production"]),
  timestamp: z.string(),
  uptimeSeconds: z.number(),
  demoModeEnabled: z.boolean(),
  dependencies: z.object({
    mongodb: z.object({
      status: ServiceStateSchema,
      readyState: z.number(),
      message: z.string().optional(),
    }),
    queue: z.object({
      mode: z.enum(["bullmq_redis", "dev_fallback", "unconfigured"]),
      status: ServiceStateSchema,
      durable: z.boolean(),
      message: z.string(),
    }),
  }),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ApiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
  }),
});

export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
