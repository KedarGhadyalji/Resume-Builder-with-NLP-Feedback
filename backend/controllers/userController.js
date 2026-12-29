import User from "../models/user.js";
import bcrypt from "bcrypt";
import Resume from "../models/Resume.js";
import { hashAnswers } from "../utils/securityQuestions.js";
import Session from "../models/Session.js";
import { endAllSessions, rotateSession, startSession } from "../utils/sessions.js";
import { securityLog } from "../utils/securityLog.js";
import { conflict, notFound, unauthorized } from "../utils/AppError.js";

// Errors are thrown as AppError (or bubble up from Mongoose) and formatted by middlewares/errorHandler.js.
// Express 5 forwards rejected promises from async handlers, so no try/catch is needed here.

// Compared when the email is unknown, so both failures take about as long.
const DUMMY_HASH = bcrypt.hashSync("no-such-account", 10);

// POST: /api/users/register
export const registerUser = async (req, res) => {
  const { name, email, password, securityQuestions } = req.body;

  if (await User.findOne({ email })) throw conflict("User already exists");

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = await User.create({ name, email, password: hashedPassword,
    ...(securityQuestions && { securityQuestions: await hashAnswers(securityQuestions) }),
  });

  const tokens = await startSession(newUser._id);
  securityLog("account_registered", newUser._id);
  newUser.password = undefined;

  return res.status(201).json({
    message: "User created successfully",
    ...tokens,
    user: newUser,
  });
};

// POST: /api/users/login
export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  const matches = user ? await user.comparePassword(password) : await bcrypt.compare(password, DUMMY_HASH);
  if (!user || !matches) {
    securityLog("login_failed", user?._id);
    throw unauthorized("Invalid email or password");
  }

  const tokens = await startSession(user._id);
  securityLog("login_succeeded", user._id);
  user.password = undefined;

  return res.status(200).json({ message: "Login successful", ...tokens, user });
};

// PUT: /api/users/password
export const changePassword = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user || !(await user.comparePassword(req.body.currentPassword))) throw unauthorized("Current password is incorrect");

  const password = await bcrypt.hash(req.body.newPassword, 10);
  await User.updateOne({ _id: user._id }, { $set: { password } });
  await endAllSessions(user._id);
  securityLog("password_changed", user._id);

  // Other devices are signed out; this one gets a new session.
  const tokens = await startSession(user._id);
  return res.status(200).json({ message: "Password changed", ...tokens });
};

// POST: /api/users/refresh
export const refreshSession = async (req, res) => res.json(await rotateSession(req.body.refreshToken));

// POST: /api/users/logout
export const logoutUser = async (req, res) => {
  await Session.deleteOne({ _id: req.sessionId });
  return res.status(204).end();
};

// GET: /api/users/data
export const getUserById = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw notFound("User not found!");

  user.password = undefined;
  return res.status(200).json({ user });
};

// GET: /api/users/resumes?page=1&limit=12
// Returns a page of lightweight resume summaries (full documents are loaded by /api/resumes/get/:id).
export const getUserResumes = async (req, res) => {
  const { page, limit } = req.validatedQuery;
  const filter = { userId: req.userId };

  const [resumes, total] = await Promise.all([
    Resume.find(filter)
      .select("title public template accent_color createdAt updatedAt")
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Resume.countDocuments(filter),
  ]);

  return res.status(200).json({
    resumes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasMore: page * limit < total,
    },
  });
};
