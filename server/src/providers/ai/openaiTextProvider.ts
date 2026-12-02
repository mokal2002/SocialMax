import { AiTextResultSchema } from "@socialmax/shared";
import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import {
  buildSystemInstruction,
  buildUserPrompt,
  type AITextProvider,
  type AITextRequest,
  type AITextResponse,
} from "./aiTextProvider.js";

export class OpenAiTextProvider implements AITextProvider {
  public readonly providerName = "openai" as const;
  private readonly apiKey: string;
  private readonly modelName: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(
    apiKey: string = env.OPENAI_API_KEY,
    modelName: string = env.OPENAI_TEXT_MODEL,
    timeoutMs: number = env.AI_REQUEST_TIMEOUT_MS,
    fetchFn: typeof fetch = fetch,
  ) {
    this.apiKey = apiKey;
    this.modelName = modelName;
    this.timeoutMs = timeoutMs;
    this.fetchFn = fetchFn;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey.trim());
  }

  async generateText(request: AITextRequest): Promise<AITextResponse> {
    if (!this.isConfigured()) {
      throw new AppError(
        400,
        "AI_PROVIDER_NOT_CONFIGURED",
        "OPENAI_API_KEY is not configured on the server.",
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const res = await this.fetchFn("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.modelName,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: buildSystemInstruction(request) },
            { role: "user", content: buildUserPrompt(request) },
          ],
        }),
      });

      if (res.status === 429) {
        throw new AppError(
          429,
          "AI_PROVIDER_QUOTA_EXCEEDED",
          "OpenAI API quota or rate limit exceeded.",
        );
      }
      if (res.status === 401 || res.status === 403) {
        throw new AppError(502, "AI_PROVIDER_AUTH_ERROR", "OpenAI API key is invalid.");
      }

      const data = (await res.json().catch(() => ({}))) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
        error?: { message?: string };
      };

      if (!res.ok) {
        throw new AppError(
          502,
          "AI_PROVIDER_ERROR",
          data.error?.message ?? "OpenAI generation failed.",
        );
      }

      const content = data.choices?.[0]?.message?.content ?? "{}";
      const parsed = AiTextResultSchema.parse(JSON.parse(content));

      return {
        provider: "openai",
        modelName: this.modelName,
        result: parsed,
        usage: data.usage
          ? {
              promptTokens: data.usage.prompt_tokens,
              completionTokens: data.usage.completion_tokens,
              totalTokens: data.usage.total_tokens,
            }
          : null,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new AppError(504, "AI_PROVIDER_TIMEOUT", "OpenAI request timed out.");
      }
      throw new AppError(
        502,
        "AI_PROVIDER_ERROR",
        error instanceof Error ? error.message : "OpenAI generation failed.",
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
