import mongoose from "mongoose";
import bcrypt from "bcrypt";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    // Account recovery. Secrets are not loaded unless a query asks for them.
    securityQuestions: { type: [{ _id: false, questionId: String, answerHash: String }], select: false },
    tokenVersion: { type: Number, default: 0 }, // raising it signs the user out everywhere
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    recoveryAttempts: { type: Number, default: 0, select: false },
    recoveryLockedUntil: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        for (const key of ["securityQuestions", "tokenVersion", "resetTokenHash", "resetTokenExpires", "recoveryAttempts", "recoveryLockedUntil"]) {
          delete ret[key];
        }
        return ret;
      },
    },
  }
);

UserSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password); // async: bcrypt work runs off the event loop
};

const User = mongoose.model("User", UserSchema);

export default User;
