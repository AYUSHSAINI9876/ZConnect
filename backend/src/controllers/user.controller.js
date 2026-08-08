import httpStatus from "http-status";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { Otp } from "../models/otp.model.js";
import bcrypt from "bcrypt";

import { Meeting } from "../models/meeting.model.js";
import { sendOtpEmail } from "../services/email.service.js";
import {
  generateOtp,
  hashOtp,
  verifyOtpHash,
  otpExpiryDate,
  maskEmail,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_EXPIRY_MINUTES,
} from "../utils/otp.js";

// In-memory mock storage for local dev without MongoDB
const mockUsers = [];
const mockOtps = new Map(); // userId -> { codeHash, attempts, createdAt, expiresAt }

const USERNAME_REGEX = /^[a-zA-Z0-9_.]{3,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Signs a full-access auth token. `purpose: "auth"` distinguishes it from the
 * short-lived pending-login token below — the auth middleware rejects anything
 * marked "otp", so a half-finished login can never be used as a session.
 */
const signAuthToken = (payload) =>
  jwt.sign({ ...payload, purpose: "auth" }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

/**
 * Signs a short-lived token that only identifies *which* login attempt is
 * awaiting a code. It carries no access rights on its own.
 */
const signOtpToken = (payload) =>
  jwt.sign({ ...payload, purpose: "otp" }, process.env.JWT_SECRET, {
    expiresIn: `${OTP_EXPIRY_MINUTES}m`,
  });

/**
 * Validates registration/login input shape. Returns an error message string, or null if valid.
 */
const validateCredentials = ({ username, password, name, email }, isRegister) => {
  if (!username || !password || (isRegister && !name)) {
    return "Please provide all required fields";
  }
  if (!USERNAME_REGEX.test(username)) {
    return "Username must be 3-30 characters (letters, numbers, underscore, dot only)";
  }
  if (isRegister && password.length < 8) {
    return "Password must be at least 8 characters";
  }
  if (isRegister && email && !EMAIL_REGEX.test(email)) {
    return "Please enter a valid email address";
  }
  return null;
};

/**
 * Creates a fresh OTP for a user, stores only its hash, and emails the code.
 * Any previous pending code for that user is discarded so only one is ever live.
 *
 * @returns {Promise<{ otpToken: string, maskedEmail: string }>}
 */
const issueOtp = async (user) => {
  const code = generateOtp();
  const codeHash = await hashOtp(code);
  const expiresAt = otpExpiryDate();
  const userId = user.id;

  if (global.isMockMode) {
    mockOtps.set(userId, { codeHash, attempts: 0, createdAt: new Date(), expiresAt });
  } else {
    await Otp.deleteMany({ userId });
    await Otp.create({ userId, codeHash, expiresAt });
  }

  await sendOtpEmail({ to: user.email, name: user.name, code });

  return {
    otpToken: signOtpToken({ id: userId, username: user.username, name: user.name }),
    maskedEmail: maskEmail(user.email),
  };
};

/**
 * Handles user login (step 1 of 2 when the account has an email on file).
 * Verifies the password, then either returns a session token directly (no email
 * on the account) or emails a one-time code and returns a pending-login token.
 *
 * @param {Object} req - Express request; body carries username and password.
 * @param {Object} res - Express response.
 */
const login = async (req, res) => {
  const username = req.body.username?.trim();
  const password = req.body.password;
  const validationError = validateCredentials({ username, password }, false);
  if (validationError) return res.status(httpStatus.BAD_REQUEST).json({ message: validationError });

  try {
    let account = null;

    if (global.isMockMode) {
      const u = mockUsers.find((m) => m.username === username);
      if (u) account = { id: u.username, username: u.username, name: u.name, email: u.email, password: u.password };
    } else {
      const u = await User.findOne({ username });
      if (u) account = { id: u._id.toString(), username: u.username, name: u.name, email: u.email, password: u.password };
    }

    if (!account) return res.status(httpStatus.NOT_FOUND).json({ message: "User Not Found" });

    const isPasswordCorrect = await bcrypt.compare(password, account.password);
    if (!isPasswordCorrect) {
      return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid Username or password" });
    }

    // Accounts created before OTP existed have no email — they keep logging in
    // with password only rather than being locked out.
    if (!account.email) {
      return res.status(httpStatus.OK).json({
        token: signAuthToken({ id: account.id, username: account.username, name: account.name }),
        name: account.name,
        otpRequired: false,
      });
    }

    const { otpToken, maskedEmail } = await issueOtp(account);
    return res.status(httpStatus.OK).json({
      otpRequired: true,
      otpToken,
      maskedEmail,
      name: account.name,
      message: `We sent a 6-digit code to ${maskedEmail}`,
    });
  } catch (e) {
    console.error("login error:", e.message);
    const isEmailFailure = /verification email|SENDGRID/i.test(e.message);
    return res.status(500).json({
      message: isEmailFailure
        ? "Couldn't send your verification code. Please try again shortly."
        : "Something went wrong. Please try again.",
    });
  }
};

/**
 * Completes login (step 2 of 2) by checking the emailed code against the stored
 * hash. Consumes the code on success, and enforces an attempt ceiling so the
 * 6-digit space can't be brute-forced.
 *
 * @param {Object} req - Express request; body carries otpToken and code.
 * @param {Object} res - Express response.
 */
const verifyOtp = async (req, res) => {
  const { otpToken, code } = req.body;
  if (!otpToken || !code) {
    return res.status(httpStatus.BAD_REQUEST).json({ message: "Verification code is required" });
  }

  let pending;
  try {
    pending = jwt.verify(otpToken, process.env.JWT_SECRET);
    if (pending.purpose !== "otp") throw new Error("wrong token type");
  } catch (e) {
    return res.status(httpStatus.UNAUTHORIZED).json({
      message: "This login attempt expired. Please sign in again.",
      restart: true,
    });
  }

  try {
    const record = global.isMockMode
      ? mockOtps.get(pending.id)
      : await Otp.findOne({ userId: pending.id });

    if (!record || new Date(record.expiresAt).getTime() < Date.now()) {
      return res.status(httpStatus.UNAUTHORIZED).json({
        message: "This code expired. Please request a new one.",
        restart: true,
      });
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      if (global.isMockMode) mockOtps.delete(pending.id);
      else await Otp.deleteMany({ userId: pending.id });
      return res.status(httpStatus.TOO_MANY_REQUESTS).json({
        message: "Too many incorrect attempts. Please sign in again.",
        restart: true,
      });
    }

    const isValid = await verifyOtpHash(String(code).trim(), record.codeHash);
    if (!isValid) {
      const attempts = record.attempts + 1;
      if (global.isMockMode) mockOtps.set(pending.id, { ...record, attempts });
      else await Otp.updateOne({ userId: pending.id }, { $set: { attempts } });

      const left = OTP_MAX_ATTEMPTS - attempts;
      return res.status(httpStatus.UNAUTHORIZED).json({
        message: left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} remaining.` : "Too many incorrect attempts. Please sign in again.",
        restart: left <= 0,
      });
    }

    // Single-use: burn the code so it can't be replayed.
    if (global.isMockMode) mockOtps.delete(pending.id);
    else await Otp.deleteMany({ userId: pending.id });

    return res.status(httpStatus.OK).json({
      token: signAuthToken({ id: pending.id, username: pending.username, name: pending.name }),
      name: pending.name,
    });
  } catch (e) {
    console.error("verifyOtp error:", e.message);
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

/**
 * Re-sends a verification code for an in-progress login, subject to a cooldown
 * so the endpoint can't be used to spam someone's inbox.
 *
 * @param {Object} req - Express request; body carries otpToken.
 * @param {Object} res - Express response.
 */
const resendOtp = async (req, res) => {
  const { otpToken } = req.body;
  if (!otpToken) return res.status(httpStatus.BAD_REQUEST).json({ message: "Missing login session" });

  let pending;
  try {
    pending = jwt.verify(otpToken, process.env.JWT_SECRET);
    if (pending.purpose !== "otp") throw new Error("wrong token type");
  } catch (e) {
    return res.status(httpStatus.UNAUTHORIZED).json({
      message: "This login attempt expired. Please sign in again.",
      restart: true,
    });
  }

  try {
    const existing = global.isMockMode
      ? mockOtps.get(pending.id)
      : await Otp.findOne({ userId: pending.id });

    if (existing) {
      const elapsed = (Date.now() - new Date(existing.createdAt).getTime()) / 1000;
      if (elapsed < OTP_RESEND_COOLDOWN_SECONDS) {
        return res.status(httpStatus.TOO_MANY_REQUESTS).json({
          message: `Please wait ${Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - elapsed)}s before requesting another code.`,
          retryAfter: Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - elapsed),
        });
      }
    }

    let account;
    if (global.isMockMode) {
      const u = mockUsers.find((m) => m.username === pending.username);
      account = u && { id: u.username, username: u.username, name: u.name, email: u.email };
    } else {
      const u = await User.findById(pending.id);
      account = u && { id: u._id.toString(), username: u.username, name: u.name, email: u.email };
    }
    if (!account?.email) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Account not found", restart: true });
    }

    const { otpToken: fresh, maskedEmail } = await issueOtp(account);
    return res.status(httpStatus.OK).json({
      otpToken: fresh,
      maskedEmail,
      message: `A new code is on its way to ${maskedEmail}`,
    });
  } catch (e) {
    console.error("resendOtp error:", e.message);
    return res.status(500).json({ message: "Couldn't resend the code. Please try again shortly." });
  }
};

/**
 * Handles new user registration.
 * Validates input, checks for existing users, hashes the password (DB and mock mode alike),
 * and creates the account. An email address is optional but enables login OTP.
 *
 * @param {Object} req - The Express request object containing name, username, password, email.
 * @param {Object} res - The Express response object used to send back the creation status.
 */
const register = async (req, res) => {
  const name = req.body.name?.trim();
  const username = req.body.username?.trim();
  const email = req.body.email?.trim().toLowerCase() || undefined;
  const password = req.body.password;
  const validationError = validateCredentials({ username, password, name, email }, true);
  if (validationError) return res.status(httpStatus.BAD_REQUEST).json({ message: validationError });

  // --- Mock Mode ---
  if (global.isMockMode) {
    if (mockUsers.some((u) => u.username === username)) {
      return res.status(httpStatus.FOUND).json({ message: "User already exists" });
    }
    if (email && mockUsers.some((u) => u.email === email)) {
      return res.status(httpStatus.FOUND).json({ message: "That email is already registered" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    mockUsers.push({ name, username, email, password: hashedPassword });
    return res.status(httpStatus.CREATED).json({ message: "User Registered Successfully" });
  }
  // -----------------------

  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) return res.status(httpStatus.FOUND).json({ message: "User already exists" });
    if (email) {
      const existingEmail = await User.findOne({ email });
      if (existingEmail) return res.status(httpStatus.FOUND).json({ message: "That email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ name, username, email, password: hashedPassword });
    await newUser.save();
    res.status(httpStatus.CREATED).json({ message: "User Registered" });
  } catch (e) {
    if (e.code === 11000) {
      return res.status(httpStatus.FOUND).json({ message: "Username or email is already registered" });
    }
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

/**
 * Retrieves the meeting history of the authenticated user (from req.user, set by authMiddleware).
 * Returns an empty history in mock mode (no persistence there).
 *
 * @param {Object} req - The Express request object; req.user is set by authMiddleware.
 * @param {Object} res - The Express response object used to return the list of meetings.
 */
const getUserHistory = async (req, res) => {
  if (global.isMockMode) return res.json([]); // Mock mode has no persistence

  try {
    const meetings = await Meeting.find({ user_id: req.user.username }).sort({ date: -1 });
    res.json(meetings);
  } catch (e) {
    res.status(500).json({ message: "Something went wrong fetching history." });
  }
};

/**
 * Adds a new meeting to the authenticated user's meeting history.
 *
 * @param {Object} req - The Express request object; req.user is set by authMiddleware.
 * @param {Object} res - The Express response object used to acknowledge the successful save.
 */
const addToHistory = async (req, res) => {
  const meetingCode = req.body.meeting_code?.trim();
  if (!meetingCode) return res.status(httpStatus.BAD_REQUEST).json({ message: "meeting_code is required" });

  if (global.isMockMode) return res.status(httpStatus.CREATED).json({ message: "Mock saved" });

  try {
    const newMeeting = new Meeting({ user_id: req.user.username, meetingCode });
    await newMeeting.save();
    res.status(httpStatus.CREATED).json({ message: "Added code to history" });
  } catch (e) {
    res.status(500).json({ message: "Something went wrong saving history." });
  }
};

export { login, verifyOtp, resendOtp, register, getUserHistory, addToHistory };
