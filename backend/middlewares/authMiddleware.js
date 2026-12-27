import jwt from "jsonwebtoken";
import User from "../models/user.js";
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
    console.error("Auth Middleware Error:", error.message);
    return next(unauthorized("Unauthorized: Invalid token"));
  }

  // A password reset raises tokenVersion, which ends older sessions.
  // Accounts and tokens created before this field count as version 0.
  const version = decoded.tv ?? 0;
  const current = await User.exists({ _id: decoded.userId, tokenVersion: version === 0 ? { $in: [0, null] } : version });
  if (!current) return next(unauthorized("Unauthorized: Session ended, please sign in again"));

  req.userId = decoded.userId;
  next();
};

export default protect;
