import express from "express";
import {
  changePassword, logoutUser, refreshSession, getUserById,
  getUserResumes,
  loginUser,
  registerUser,
} from "../controllers/userController.js";
import protect from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validate.js";
import { accountLimiter, loginLimiter, recoveryLimiter, refreshLimiter, registerLimiter } from "../middlewares/rateLimit.js";
import {
  listQuestions,
  resetPassword,
  setQuestions,
  startRecovery,
  verifyAnswers,
} from "../controllers/recoveryController.js";
import { deleteAccount, exportData } from "../controllers/accountController.js";
import { forgotBody, listQuery, loginBody, registerBody, resetBody, refreshBody, deleteAccountBody, changePasswordBody, setQuestionsBody, verifyBody } from "../schemas/user.js";

const userRouter = express.Router();

userRouter.post("/register", registerLimiter, validate({ body: registerBody }), registerUser);
userRouter.post("/login", loginLimiter, validate({ body: loginBody }), accountLimiter, loginUser);
userRouter.get("/data", protect, getUserById);
userRouter.get("/resumes", protect, validate({ query: listQuery }), getUserResumes);

userRouter.get("/security-questions", listQuestions);
userRouter.put("/security-questions", recoveryLimiter, protect, validate({ body: setQuestionsBody }), setQuestions);
userRouter.post("/forgot-password/questions", recoveryLimiter, validate({ body: forgotBody }), startRecovery);
userRouter.post("/forgot-password/verify", recoveryLimiter, validate({ body: verifyBody }), verifyAnswers);
userRouter.post("/forgot-password/reset", recoveryLimiter, validate({ body: resetBody }), resetPassword);

userRouter.put("/password", recoveryLimiter, protect, validate({ body: changePasswordBody }), changePassword);

userRouter.post("/refresh", refreshLimiter, validate({ body: refreshBody }), refreshSession);
userRouter.post("/logout", protect, logoutUser);

userRouter.get("/export", protect, exportData);
userRouter.delete("/account", recoveryLimiter, protect, validate({ body: deleteAccountBody }), deleteAccount);

export default userRouter;
