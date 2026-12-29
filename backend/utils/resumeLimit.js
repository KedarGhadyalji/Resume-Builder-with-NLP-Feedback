import Resume from "../models/Resume.js";
import { AppError } from "./AppError.js";
import { securityLog } from "./securityLog.js";

// Stops one account from filling the free database.
export const assertRoomForResume = async (userId) => {
  const max = Number.parseInt(process.env.MAX_RESUMES, 10) || 50;
  if ((await Resume.countDocuments({ userId })) < max) return;
  securityLog("resume_limit_reached", userId);
  throw new AppError(409, "RESUME_LIMIT", `You can keep up to ${max} resumes. Delete one to add another.`);
};
