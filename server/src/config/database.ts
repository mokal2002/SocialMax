import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "./logger.js";

export interface MongoHealthStatus {
  status: "connected" | "disconnected";
  readyState: number;
  message?: string;
}

let lastConnectionError: string | undefined;

export async function connectDatabase(uri: string = env.MONGODB_URI): Promise<boolean> {
  try {
    mongoose.set("strictQuery", true);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    lastConnectionError = undefined;
    logger.info({ readyState: mongoose.connection.readyState }, "Connected to MongoDB");
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown MongoDB connection error";
    lastConnectionError = message;
    logger.warn({ err: message }, "Unable to connect to MongoDB at startup");
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getMongoHealthStatus(): MongoHealthStatus {
  const readyState = mongoose.connection.readyState;
  if (readyState === 1) {
    return { status: "connected", readyState };
  }
  return {
    status: "disconnected",
    readyState,
    message:
      lastConnectionError ??
      "MongoDB is not connected. Start MongoDB locally (e.g. via docker compose up -d) or configure MONGODB_URI.",
  };
}
