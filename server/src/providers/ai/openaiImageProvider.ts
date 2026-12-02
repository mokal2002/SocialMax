import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import type { AIImageProvider, AIImageRequest, AIImageResponse } from "./aiMediaProvider.js";

function mapAspectRatioToOpenAiSize(aspectRatio: AIImageRequest["aspectRatio"]): string {
  switch (aspectRatio) {
    case "16:9":
      return "1792x1024";
    case "9:16":
    case "4:5":
      return "1024x1792";
    case "1:1":
    default:
      return "1024x1024";
  }
}

export class OpenAiImageProvider implements AIImageProvider {
  public readonly providerName = "openai" as const;
  private readonly apiKey: string;
  private readonly modelName: string;
  private readonly fetchFn: typeof fetch;

  constructor(
    apiKey: string = env.OPENAI_API_KEY,
    modelName = "dall-e-3",
    fetchFn: typeof fetch = fetch,
  ) {
    this.apiKey = apiKey;
    this.modelName = modelName;
    this.fetchFn = fetchFn;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey.trim());
  }

  async generateImage(request: AIImageRequest): Promise<AIImageResponse> {
    if (!this.isConfigured()) {
      throw new AppError(
        400,
        "AI_PROVIDER_NOT_CONFIGURED",
        "OPENAI_API_KEY is not configured on the server.",
      );
    }

    const res = await this.fetchFn("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.modelName,
        prompt: `${request.prompt}. Style: ${request.style}.`,
        n: 1,
        size: mapAspectRatioToOpenAiSize(request.aspectRatio),
        response_format: "b64_json",
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      data?: Array<{ b64_json?: string }>;
      error?: { message?: string };
    };

    if (res.status === 429) {
      throw new AppError(429, "AI_PROVIDER_QUOTA_EXCEEDED", "OpenAI image quota exceeded.");
    }

    const b64 = data.data?.[0]?.b64_json;
    if (!res.ok || !b64) {
      throw new AppError(
        502,
        "AI_IMAGE_ERROR",
        data.error?.message ?? "OpenAI image generation failed.",
      );
    }

    return {
      provider: "openai",
      modelName: this.modelName,
      mimeType: "image/png",
      buffer: Buffer.from(b64, "base64"),
      costEstimate: null,
    };
  }
}
