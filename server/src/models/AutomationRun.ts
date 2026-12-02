import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface AutomationRunDocument extends Document {
  automationId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  status: "completed" | "skipped_paused" | "skipped_quiet_hours" | "failed";
  generatedPostId: Types.ObjectId | null;
  logs: string[];
  startedAt: Date;
  finishedAt: Date;
}

const automationRunSchema = new Schema<AutomationRunDocument>(
  {
    automationId: {
      type: Schema.Types.ObjectId,
      ref: "Automation",
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["completed", "skipped_paused", "skipped_quiet_hours", "failed"],
      required: true,
    },
    generatedPostId: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      default: null,
    },
    logs: { type: [String], default: [] },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date, required: true },
  },
  { timestamps: false },
);

automationRunSchema.index({ workspaceId: 1, startedAt: -1 });

export const AutomationRunModel: Model<AutomationRunDocument> =
  mongoose.models.AutomationRun ??
  mongoose.model<AutomationRunDocument>("AutomationRun", automationRunSchema);
