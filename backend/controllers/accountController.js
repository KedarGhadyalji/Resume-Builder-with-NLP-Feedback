import Resume from "../models/Resume.js";
import User from "../models/user.js";
import { unauthorized } from "../utils/AppError.js";
import { deletePhotos } from "../utils/photos.js";
import { QUESTIONS } from "../utils/securityQuestions.js";
import { securityLog } from "../utils/securityLog.js";
import { endAllSessions } from "../utils/sessions.js";

// Everything the account holds, without password or answer hashes.
export const exportData = async (req, res) => {
  const user = await User.findById(req.userId).select("+securityQuestions");
  if (!user) throw unauthorized("Unauthorized: Account not found");
  const resumes = await Resume.find({ userId: req.userId }).select("-userId -__v");
  const securityQuestions = (user.securityQuestions ?? []).map(
    (item) => QUESTIONS.find((q) => q.id === item.questionId)?.text,
  );
  return res.json({
    exportedAt: new Date().toISOString(),
    account: { name: user.name, email: user.email, createdAt: user.createdAt, securityQuestions },
    resumes,
  });
};

export const deleteAccount = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user || !(await user.comparePassword(req.body.password))) throw unauthorized("Password is incorrect");

  const resumes = await Resume.find({ userId: user._id }).select("+imageFileIds");
  const photosLeft = await deletePhotos(resumes.flatMap((r) => r.imageFileIds ?? []));
  await Resume.deleteMany({ userId: user._id });
  await endAllSessions(user._id);
  await User.deleteOne({ _id: user._id }); // last, so a failure above can simply be retried
  securityLog("account_deleted", user._id);

  return res.json({ message: "Your account and resumes were deleted", photosLeft });
};
