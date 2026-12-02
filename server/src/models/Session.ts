import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface SessionDocument extends Document {
  tokenHash: string;
  userId: Types.ObjectId;
  csrfToken: string;
  expiresAt: Date;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<SessionDocument>(
  {
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    csrfToken: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    userAgent: {
      type: String,
      default: null,
    },
    ipAddress: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

export const SessionModel: Model<SessionDocument> =
  mongoose.models.Session ?? mongoose.model<SessionDocument>("Session", sessionSchema);
