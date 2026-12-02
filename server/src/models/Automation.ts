import { SOCIAL_PROVIDERS, type SocialProvider } from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface AutomationDocument extends Document {
  workspaceId: Types.ObjectId;
  createdBy: Types.ObjectId;
  name: string;
  topic: string;
  platforms: SocialProvider[];
  enabled: boolean;
  scheduleCron: string;
  timezone: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  useAiText: boolean;
  useAiMedia: boolean;
  approvalMode: "approval_required" | "auto_publish";
  lastRunAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const automationSchema = new Schema<AutomationDocument>(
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
    name: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    platforms: { type: [String], enum: SOCIAL_PROVIDERS, required: true },
    enabled: { type: Boolean, default: true },
    scheduleCron: { type: String, default: "0 9 * * 1" },
    timezone: { type: String, default: "UTC" },
    quietHoursStart: { type: String, default: "22:00" },
    quietHoursEnd: { type: String, default: "07:00" },
    useAiText: { type: Boolean, default: true },
    useAiMedia: { type: Boolean, default: false },
    approvalMode: {
      type: String,
      enum: ["approval_required", "auto_publish"],
      required: true,
      default: "approval_required",
    },
    lastRunAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const AutomationModel: Model<AutomationDocument> =
  mongoose.models.Automation ?? mongoose.model<AutomationDocument>("Automation", automationSchema);
