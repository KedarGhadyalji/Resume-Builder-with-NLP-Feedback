import { securityLog } from "../utils/securityLog.js";
import jwt from "jsonwebtoken";
import Session from "../models/Session.js";
import { unauthorized } from "../utils/AppError.js";

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(unauthorized("Unauthorized: No token provided"));
  }

  let decoded;
  try {
    decoded = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    securityLog("token_rejected", undefined, { reason: error.name });
    return next(unauthorized("Unauthorized: Invalid token"));
  }

  // The session is deleted by logout and password changes, so those take effect at once.
  const live = decoded.sid && (await Session.exists({ _id: decoded.sid, userId: decoded.userId }));
  if (!live) {
    securityLog("session_rejected", decoded.userId);
    return next(unauthorized("Unauthorized: Session ended, please sign in again"));
  }

  req.sessionId = decoded.sid;
  req.userId = decoded.userId;
  next();
};

export default protect;
