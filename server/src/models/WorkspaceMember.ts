import { WORKSPACE_ROLES, type WorkspaceRole } from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface WorkspaceMemberDocument extends Document {
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  role: WorkspaceRole;
  status: "active" | "invited";
  createdAt: Date;
  updatedAt: Date;
}

const workspaceMemberSchema = new Schema<WorkspaceMemberDocument>(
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
      index: true,
    },
    role: {
      type: String,
      enum: WORKSPACE_ROLES,
      required: true,
      default: "editor",
    },
    status: {
      type: String,
      enum: ["active", "invited"],
      required: true,
      default: "active",
    },
  },
  {
    timestamps: true,
  },
);

workspaceMemberSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });

export const WorkspaceMemberModel: Model<WorkspaceMemberDocument> =
  mongoose.models.WorkspaceMember ??
  mongoose.model<WorkspaceMemberDocument>("WorkspaceMember", workspaceMemberSchema);
