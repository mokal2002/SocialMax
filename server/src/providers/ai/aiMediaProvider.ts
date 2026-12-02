import type { AiProviderName, GenerateAiImageInput, GenerateAiVideoInput } from "@socialmax/shared";

export interface AIImageRequest extends GenerateAiImageInput {
  brandVoice?: string;
}

export interface AIImageResponse {
  provider: AiProviderName;
  modelName: string;
  mimeType: "image/png" | "image/jpeg";
  buffer: Buffer;
  costEstimate: string | null;
}

export interface AIImageProvider {
  readonly providerName: AiProviderName;
  isConfigured(): boolean;
  generateImage(request: AIImageRequest): Promise<AIImageResponse>;
}

export interface AIVideoJobStartResult {
  provider: string;
  modelName: string;
  providerJobId: string;
  costEstimate: string | null;
}

export interface AIVideoJobPollResult {
  status: "queued" | "processing" | "completed" | "failed" | "cancelled";
  videoBuffer?: Buffer;
  mimeType?: "video/mp4";
  error?: string;
}

export interface AIVideoProvider {
  readonly providerName: string;
  isConfigured(): boolean;
  startVideoJob(request: GenerateAiVideoInput): Promise<AIVideoJobStartResult>;
  pollVideoJob(providerJobId: string): Promise<AIVideoJobPollResult>;
  cancelVideoJob(providerJobId: string): Promise<void>;
}
