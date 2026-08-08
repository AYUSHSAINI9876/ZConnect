import mongoose, { Schema } from "mongoose";
const userScheme = new Schema({
  name: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  // Optional so pre-existing accounts (created before OTP was added) keep working.
  // `sparse` lets multiple documents omit it while still enforcing uniqueness
  // among those that do have one.
  email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
});
const User = mongoose.model("User", userScheme);
export { User };
