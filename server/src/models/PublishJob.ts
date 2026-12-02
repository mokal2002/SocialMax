import { SOCIAL_PROVIDERS, type SocialProvider } from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface PublishJobDocument extends Document {
  workspaceId: Types.ObjectId;
  postId: Types.ObjectId;
  postVariantId: Types.ObjectId;
  provider: SocialProvider;
  scheduledAt: Date;
  status: "queued" | "processing" | "completed" | "failed" | "cancelled";
  idempotencyKey: string;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  isTransientError: boolean | null;
  providerPostId: string | null;
  queueMode: "bullmq_redis" | "dev_fallback";
  createdAt: Date;
  updatedAt: Date;
}

const publishJobSchema = new Schema<PublishJobDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    postId: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true,
    },
    postVariantId: {
      type: Schema.Types.ObjectId,
      ref: "PostVariant",
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: SOCIAL_PROVIDERS,
      required: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["queued", "processing", "completed", "failed", "cancelled"],
      required: true,
      default: "queued",
      index: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    lastError: {
      type: String,
      default: null,
    },
    isTransientError: {
      type: Boolean,
      default: null,
    },
    providerPostId: {
      type: String,
      default: null,
    },
    queueMode: {
      type: String,
      enum: ["bullmq_redis", "dev_fallback"],
      required: true,
      default: "dev_fallback",
    },
  },
  { timestamps: true },
);

publishJobSchema.index({ workspaceId: 1, createdAt: -1 });

export const PublishJobModel: Model<PublishJobDocument> =
  mongoose.models.PublishJob ?? mongoose.model<PublishJobDocument>("PublishJob", publishJobSchema);
