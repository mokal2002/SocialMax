import { SOCIAL_PROVIDERS, type SocialProvider } from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface InboxItemDocument extends Document {
  workspaceId: Types.ObjectId;
  socialAccountId: Types.ObjectId;
  provider: SocialProvider;
  itemType: "comment" | "message" | "mention";
  externalId: string;
  authorName: string;
  authorHandle: string | null;
  body: string;
  status: "unread" | "read" | "resolved";
  replyText: string | null;
  repliedAt: Date | null;
  receivedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const inboxItemSchema = new Schema<InboxItemDocument>(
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
    itemType: {
      type: String,
      enum: ["comment", "message", "mention"],
      required: true,
    },
    externalId: { type: String, required: true },
    authorName: { type: String, required: true },
    authorHandle: { type: String, default: null },
    body: { type: String, required: true },
    status: {
      type: String,
      enum: ["unread", "read", "resolved"],
      default: "unread",
    },
    replyText: { type: String, default: null },
    repliedAt: { type: Date, default: null },
    receivedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

inboxItemSchema.index({ workspaceId: 1, receivedAt: -1 });

export const InboxItemModel: Model<InboxItemDocument> =
  mongoose.models.InboxItem ?? mongoose.model<InboxItemDocument>("InboxItem", inboxItemSchema);
