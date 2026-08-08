import mongoose, { Schema } from "mongoose";

/**
 * A pending one-time password for a login attempt.
 *
 * The code itself is never stored — only a bcrypt hash of it — so a database
 * leak can't be replayed into account access. Documents self-delete via a TTL
 * index on `expiresAt`, so expired codes don't accumulate.
 */
const otpSchema = new Schema({
  userId: { type: String, required: true, index: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  // MongoDB removes the document once this timestamp passes.
  expiresAt: { type: Date, required: true, expires: 0 },
});

const Otp = mongoose.model("Otp", otpSchema);
export { Otp };
