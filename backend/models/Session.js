import mongoose from "mongoose";

// One signed-in device. Deleting the document signs that device out at once.
const SessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true }, // the current refresh token, hashed
    usedHashes: { type: [String], default: [] }, // earlier ones, to spot a stolen copy being reused
    expiresAt: { type: Date, required: true, expires: 0 }, // MongoDB removes expired sessions
  },
  { timestamps: true },
);

export default mongoose.model("Session", SessionSchema);
