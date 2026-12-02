import bcrypt from "bcryptjs";
import { env } from "../config/env.js";

const BCRYPT_ROUNDS = env.NODE_ENV === "production" ? 12 : 10;

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(plainPassword: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash);
}
