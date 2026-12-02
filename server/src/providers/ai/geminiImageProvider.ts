import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import type { AIImageProvider, AIImageRequest, AIImageResponse } from "./aiMediaProvider.js";

export class GeminiImageProvider implements AIImageProvider {
  public readonly providerName = "gemini" as const;
  private readonly apiKey: string;
  private readonly modelName: string;

  constructor(apiKey: string = env.GEMINI_API_KEY, modelName = "imagen-4.0-generate-001") {
    this.apiKey = apiKey;
    this.modelName = modelName;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey.trim());
  }

  async generateImage(request: AIImageRequest): Promise<AIImageResponse> {
    if (!this.isConfigured()) {
      throw new AppError(
        400,
        "AI_PROVIDER_NOT_CONFIGURED",
        "GEMINI_API_KEY is not configured on the server.",
      );
    }

    const ai = new GoogleGenAI({ apiKey: this.apiKey });
    const prompt = `${request.prompt}. Style: ${request.style}. Target platform: ${request.platform}.`;

    try {
      const response = await ai.models.generateImages({
        model: this.modelName,
        prompt,
        config: {
          numberOfImages: 1,
          aspectRatio: request.aspectRatio === "4:5" ? "3:4" : request.aspectRatio,
        },
      });

      const b64 = response.generatedImages?.[0]?.image?.imageBytes;
      if (!b64) {
        throw new AppError(502, "AI_IMAGE_EMPTY", "Gemini did not return image bytes.");
      }

      return {
        provider: "gemini",
        modelName: this.modelName,
        mimeType: "image/png",
        buffer: Buffer.from(b64, "base64"),
        costEstimate: null,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        502,
        "AI_IMAGE_ERROR",
        error instanceof Error ? error.message : "Gemini image generation failed.",
      );
    }
  }
}
