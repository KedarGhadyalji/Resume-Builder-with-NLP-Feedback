import crypto from "node:crypto";
import bcrypt from "bcrypt";
import User from "../models/user.js";
import { AppError, unauthorized } from "../utils/AppError.js";
import { answersMatch, decoyQuestionIds, hashAnswers, QUESTIONS } from "../utils/securityQuestions.js";
import { endAllSessions } from "../utils/sessions.js";
import { securityLog } from "../utils/securityLog.js";

const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const RESET_MS = 10 * 60 * 1000;

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");
// One message for wrong answers, unknown emails and locked accounts, so none can be told apart.
const failed = () =>
  new AppError(400, "RECOVERY_FAILED", "Those answers do not match, or there were too many attempts. Try again in 15 minutes.");

export const listQuestions = (req, res) => res.json({ questions: QUESTIONS });

export const setQuestions = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user || !(await user.comparePassword(req.body.password))) throw unauthorized("Password is incorrect");

  await User.updateOne({ _id: user._id }, { $set: { securityQuestions: await hashAnswers(req.body.securityQuestions) } });
  securityLog("security_questions_set", user._id);
  return res.json({ message: "Security questions saved" });
};

export const startRecovery = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email }).select("+securityQuestions");
  const stored = user?.securityQuestions;
  const ids = stored?.length === 2 ? stored.map((q) => q.questionId) : decoyQuestionIds(email);
  return res.json({ questions: ids.map((id) => QUESTIONS.find((q) => q.id === id)) });
};

export const verifyAnswers = async (req, res) => {
  const { email, answers } = req.body;
  const now = new Date();
  // Count the attempt before checking it, so parallel guesses cannot slip past the limit.
  const user = await User.findOneAndUpdate(
    { email, $or: [{ recoveryLockedUntil: null }, { recoveryLockedUntil: { $lte: now } }] },
    { $inc: { recoveryAttempts: 1 } },
    { returnDocument: "after" },
  ).select("+securityQuestions +recoveryAttempts");

  const match = await answersMatch(user?.securityQuestions, answers);
  if (!user) throw failed();

  if (!match || user.recoveryAttempts > MAX_ATTEMPTS) {
    if (user.recoveryAttempts >= MAX_ATTEMPTS) {
      await User.updateOne(
        { _id: user._id },
        { $set: { recoveryAttempts: 0, recoveryLockedUntil: new Date(now.getTime() + LOCK_MS) } },
      );
      securityLog("recovery_locked", user._id);
    }
    securityLog("recovery_answers_rejected", user._id);
    throw failed();
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  await User.updateOne(
    { _id: user._id },
    { $set: { resetTokenHash: sha256(resetToken), resetTokenExpires: new Date(now.getTime() + RESET_MS), recoveryAttempts: 0 } },
  );
  securityLog("recovery_answers_accepted", user._id);
  return res.json({ resetToken });
};

export const resetPassword = async (req, res) => {
  const password = await bcrypt.hash(req.body.password, 10);
  // Matching and removing the token in one step makes it single use.
  const user = await User.findOneAndUpdate(
    { resetTokenHash: sha256(req.body.resetToken), resetTokenExpires: { $gt: new Date() } },
    { $set: { password }, $unset: { resetTokenHash: 1, resetTokenExpires: 1 } },
  );
  if (!user) throw new AppError(400, "RESET_TOKEN_INVALID", "This reset has expired. Please start again.");

  await endAllSessions(user._id);
  securityLog("password_reset", user._id);
  return res.json({ message: "Password changed. Please sign in again." });
};
