import { SOCIAL_PROVIDERS, type SocialProvider } from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface AnalyticsSnapshotDocument extends Document {
  workspaceId: Types.ObjectId;
  socialAccountId: Types.ObjectId;
  provider: SocialProvider;
  postVariantId: Types.ObjectId | null;
  metricDate: Date;
  metrics: {
    impressions: number;
    reach: number;
    engagements: number;
    clicks: number;
    followers: number;
  };
  source: string;
  fetchedAt: Date;
  createdAt: Date;
}

const analyticsSnapshotSchema = new Schema<AnalyticsSnapshotDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    socialAccountId: {
      type: Schema.Types.ObjectId,
      ref: "SocialAccount",
      required: true,
    },
    provider: {
      type: String,
      enum: SOCIAL_PROVIDERS,
      required: true,
    },
    postVariantId: {
      type: Schema.Types.ObjectId,
      ref: "PostVariant",
      default: null,
    },
    metricDate: {
      type: Date,
      required: true,
      index: true,
    },
    metrics: {
      impressions: { type: Number, default: 0 },
      reach: { type: Number, default: 0 },
      engagements: { type: Number, default: 0 },
      clicks: { type: Number, default: 0 },
      followers: { type: Number, default: 0 },
    },
    source: { type: String, required: true },
    fetchedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

analyticsSnapshotSchema.index({ workspaceId: 1, metricDate: -1 });

export const AnalyticsSnapshotModel: Model<AnalyticsSnapshotDocument> =
  mongoose.models.AnalyticsSnapshot ??
  mongoose.model<AnalyticsSnapshotDocument>("AnalyticsSnapshot", analyticsSnapshotSchema);
