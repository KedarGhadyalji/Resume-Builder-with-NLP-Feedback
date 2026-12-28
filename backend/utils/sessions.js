import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Session from "../models/Session.js";
import { unauthorized } from "./AppError.js";
import { securityLog } from "./securityLog.js";

const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // sign in again after a week, however often you refresh

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const newRefreshToken = (sessionId) => `${sessionId}.${crypto.randomBytes(32).toString("hex")}`;
const accessToken = (userId, sessionId) =>
  jwt.sign({ userId, sid: sessionId }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "15m" });

export const startSession = async (userId) => {
  const _id = new mongoose.Types.ObjectId();
  const refreshToken = newRefreshToken(_id);
  await Session.create({ _id, userId, tokenHash: hash(refreshToken), expiresAt: new Date(Date.now() + SESSION_MS) });
  return { token: accessToken(userId, _id), refreshToken };
};

// Each refresh token works once.
export const rotateSession = async (oldToken) => {
  const [sessionId] = oldToken.split(".");
  const ended = () => unauthorized("Unauthorized: Session ended, please sign in again");
  if (!mongoose.isValidObjectId(sessionId)) throw ended();

  const oldHash = hash(oldToken);
  const refreshToken = newRefreshToken(sessionId);
  const session = await Session.findOneAndUpdate(
    { _id: sessionId, tokenHash: oldHash, expiresAt: { $gt: new Date() } },
    { $set: { tokenHash: hash(refreshToken) }, $push: { usedHashes: { $each: [oldHash], $slice: -100 } } },
  );
  if (session) return { token: accessToken(session.userId, sessionId), refreshToken };

  // A used token coming back means two parties hold it, so end the session for both.
  const { deletedCount } = await Session.deleteOne({ _id: sessionId, usedHashes: oldHash });
  if (deletedCount) securityLog("refresh_token_reused");
  throw ended();
};

export const endAllSessions = (userId) => Session.deleteMany({ userId });
