import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface WorkspaceDocument extends Document {
  name: string;
  slug: string;
  ownerId: Types.ObjectId;
  timezone: string;
  brandVoice: string;
  brandGuidelines: string;
  createdAt: Date;
  updatedAt: Date;
}

const workspaceSchema = new Schema<WorkspaceDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    timezone: {
      type: String,
      default: "UTC",
    },
    brandVoice: {
      type: String,
      default: "",
    },
    brandGuidelines: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

export const WorkspaceModel: Model<WorkspaceDocument> =
  mongoose.models.Workspace ?? mongoose.model<WorkspaceDocument>("Workspace", workspaceSchema);
