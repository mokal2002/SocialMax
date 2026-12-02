import type { GenerateAiVideoInput } from "@socialmax/shared";
import { AppError } from "../../middleware/errorHandler.js";
import type {
  AIVideoJobPollResult,
  AIVideoJobStartResult,
  AIVideoProvider,
} from "./aiMediaProvider.js";

export class UnconfiguredVideoProvider implements AIVideoProvider {
  public readonly providerName = "unconfigured";

  isConfigured(): boolean {
    return false;
  }

  async startVideoJob(_request: GenerateAiVideoInput): Promise<AIVideoJobStartResult> {
    throw new AppError(
      400,
      "AI_VIDEO_PROVIDER_NOT_CONFIGURED",
      "No AI video generation provider is configured on the server. Video generation is never simulated.",
    );
  }

  async pollVideoJob(_providerJobId: string): Promise<AIVideoJobPollResult> {
    throw new AppError(
      400,
      "AI_VIDEO_PROVIDER_NOT_CONFIGURED",
      "No AI video generation provider is configured.",
    );
  }

  async cancelVideoJob(_providerJobId: string): Promise<void> {
    return;
  }
}
