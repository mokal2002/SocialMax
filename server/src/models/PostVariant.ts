import {
  POST_STATUSES,
  SOCIAL_PROVIDERS,
  type PostStatus,
  type SocialProvider,
} from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface PostVariantDocument extends Document {
  postId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  socialAccountId: Types.ObjectId | null;
  provider: SocialProvider;
  caption: string;
  hashtags: string[];
  mediaAssetIds: Types.ObjectId[];
  providerOptions: Record<string, unknown>;
  status: PostStatus;
  providerPostId: string | null;
  publishedAt: Date | null;
  lastError: string | null;
  attemptCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const postVariantSchema = new Schema<PostVariantDocument>(
  {
    postId: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    socialAccountId: {
      type: Schema.Types.ObjectId,
      default: null,
    },
    provider: {
      type: String,
      enum: SOCIAL_PROVIDERS,
      required: true,
    },
    caption: {
      type: String,
      default: "",
    },
    hashtags: {
      type: [String],
      default: [],
    },
    mediaAssetIds: {
      type: [Schema.Types.ObjectId],
      ref: "MediaAsset",
      default: [],
    },
    providerOptions: {
      type: Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: POST_STATUSES,
      required: true,
      default: "draft",
    },
    providerPostId: {
      type: String,
      default: null,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
    },
    attemptCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

export const PostVariantModel: Model<PostVariantDocument> =
  mongoose.models.PostVariant ??
  mongoose.model<PostVariantDocument>("PostVariant", postVariantSchema);
