import type { AiProviderName, AiTextResult, GenerateAiTextInput } from "@socialmax/shared";

export interface AITextRequest extends GenerateAiTextInput {
  brandVoice?: string;
  brandGuidelines?: string;
}

export interface AITextResponse {
  provider: AiProviderName;
  modelName: string;
  result: AiTextResult;
  usage: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  } | null;
}

export interface AITextProvider {
  readonly providerName: AiProviderName;
  isConfigured(): boolean;
  generateText(request: AITextRequest): Promise<AITextResponse>;
}

export function buildSystemInstruction(request: AITextRequest): string {
  const parts = [
    "You are SocialMax AI, a helpful social media copywriting assistant.",
    "Always output a JSON object matching the requested schema.",
    "CRITICAL TRUTHFULNESS RULES:",
    "- Never invent or fabricate company facts, customer testimonials, statistics, percentages, or citations.",
    "- If the user brief mentions claims, metrics, or product specs that should be verified by a human, add a concise reminder to the `warnings` array.",
    "- Your output is always a draft for human review.",
  ];

  if (request.brandVoice?.trim()) {
    parts.push(`Workspace Brand Voice: ${request.brandVoice.trim()}`);
  }
  if (request.brandGuidelines?.trim()) {
    parts.push(`Workspace Content Guidelines: ${request.brandGuidelines.trim()}`);
  }

  return parts.join("\n");
}

export function buildUserPrompt(request: AITextRequest): string {
  const lines = [
    `Task Type: ${request.taskType}`,
    `Target Platforms: ${request.platforms.join(", ")}`,
    `Tone: ${request.tone}`,
    `Language: ${request.language}`,
    `Audience: ${request.audience}`,
    `Desired Length: ${request.length}`,
    `Topic / Brief: ${request.topic}`,
  ];

  if (request.targetLanguage?.trim()) {
    lines.push(`Target Translation Language: ${request.targetLanguage.trim()}`);
  }
  if (request.objective?.trim()) {
    lines.push(`Campaign Objective: ${request.objective.trim()}`);
  }
  if (request.keywordsToInclude?.trim()) {
    lines.push(`Keywords to Include: ${request.keywordsToInclude.trim()}`);
  }
  if (request.hashtagsToAvoid?.trim()) {
    lines.push(`Hashtags to Avoid: ${request.hashtagsToAvoid.trim()}`);
  }
  if (request.variationCount && request.variationCount > 1) {
    lines.push(
      `Generate ${request.variationCount} distinct caption options in the "variations" array.`,
    );
  }
  if (request.referenceText?.trim()) {
    lines.push(`Reference Material:\n${request.referenceText.trim()}`);
  }

  lines.push(
    "Return JSON with: caption (string), hashtags (string[]), suggestedCta (string), altText (string), rationale (string), variations (string[]), warnings (string[]), and platformVariants (array of { platform, caption, hashtags }). Tailor each platformVariant to its platform's style and character limits.",
  );

  return lines.join("\n");
}
