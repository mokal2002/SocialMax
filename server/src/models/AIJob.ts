import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface AiJobDocument extends Document {
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  provider: string;
  modelName: string;
  taskType: string;
  inputSummary: string;
  status: "completed" | "failed" | "queued" | "processing" | "cancelled";
  result: Record<string, unknown> | null;
  mediaAssetId: Types.ObjectId | null;
  providerJobId: string | null;
  costEstimate: string | null;
  usage: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  } | null;
  error: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const aiJobSchema = new Schema<AiJobDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    provider: {
      type: String,
      required: true,
    },
    modelName: {
      type: String,
      required: true,
    },
    taskType: {
      type: String,
      required: true,
    },
    inputSummary: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["completed", "failed", "queued", "processing", "cancelled"],
      required: true,
    },
    result: {
      type: Schema.Types.Mixed,
      default: null,
    },
    mediaAssetId: {
      type: Schema.Types.ObjectId,
      ref: "MediaAsset",
      default: null,
    },
    providerJobId: {
      type: String,
      default: null,
    },
    costEstimate: {
      type: String,
      default: null,
    },
    usage: {
      type: Schema.Types.Mixed,
      default: null,
    },
    error: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

aiJobSchema.index({ workspaceId: 1, createdAt: -1 });

export const AiJobModel: Model<AiJobDocument> =
  mongoose.models.AIJob ?? mongoose.model<AiJobDocument>("AIJob", aiJobSchema);
