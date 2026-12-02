import { POST_STATUSES, type PostStatus } from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface PostDocument extends Document {
  workspaceId: Types.ObjectId;
  createdBy: Types.ObjectId;
  title: string;
  internalNotes: string;
  status: PostStatus;
  scheduledAt: Date | null;
  timezone: string;
  approvalRequired: boolean;
  approvedBy: Types.ObjectId | null;
  approvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<PostDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    internalNotes: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: POST_STATUSES,
      required: true,
      default: "draft",
      index: true,
    },
    scheduledAt: {
      type: Date,
      default: null,
      index: true,
    },
    timezone: {
      type: String,
      default: "UTC",
    },
    approvalRequired: {
      type: Boolean,
      default: true,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

postSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });

export const PostModel: Model<PostDocument> =
  mongoose.models.Post ?? mongoose.model<PostDocument>("Post", postSchema);
