import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface OAuthStateDocument extends Document {
  state: string;
  provider: string;
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  expiresAt: Date;
  createdAt: Date;
}

const oAuthStateSchema = new Schema<OAuthStateDocument>(
  {
    state: {
      type: String,
      required: true,
      unique: true,
    },
    provider: {
      type: String,
      required: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const OAuthStateModel: Model<OAuthStateDocument> =
  mongoose.models.OAuthState ?? mongoose.model<OAuthStateDocument>("OAuthState", oAuthStateSchema);
