import httpStatus from "http-status";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import bcrypt from "bcrypt";

import { Meeting } from "../models/meeting.model.js";
// In-memory mock storage for local dev without MongoDB
const mockUsers = [];

const USERNAME_REGEX = /^[a-zA-Z0-9_.]{3,30}$/;

/**
 * Signs a JWT for a user. The payload is intentionally minimal (id, username, name) —
 * enough for downstream routes to trust the caller's identity without another DB round-trip.
 */
const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

/**
 * Validates registration/login input shape. Returns an error message string, or null if valid.
 */
const validateCredentials = ({ username, password, name }, isRegister) => {
  if (!username || !password || (isRegister && !name)) {
    return "Please provide all required fields";
  }
  if (!USERNAME_REGEX.test(username)) {
    return "Username must be 3-30 characters (letters, numbers, underscore, dot only)";
  }
  if (isRegister && password.length < 8) {
    return "Password must be at least 8 characters";
  }
  return null;
};

/**
 * Handles user login.
 * Verifies credentials (DB or in-memory mock store) and returns a signed JWT on success.
 *
 * @param {Object} req - The Express request object containing username and password in the body.
 * @param {Object} res - The Express response object used to send back statuses and JSON data.
 */
const login = async (req, res) => {
  const username = req.body.username?.trim();
  const password = req.body.password;
  const validationError = validateCredentials({ username, password }, false);
  if (validationError) return res.status(httpStatus.BAD_REQUEST).json({ message: validationError });

  // --- Mock Mode ---
  if (global.isMockMode) {
    const user = mockUsers.find((u) => u.username === username);
    if (!user) return res.status(httpStatus.NOT_FOUND).json({ message: "User Not Found" });

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid Username or password" });
    }

    const token = signToken({ id: user.username, username: user.username, name: user.name });
    return res.status(httpStatus.OK).json({ token, name: user.name });
  }
  // -----------------------

  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(httpStatus.NOT_FOUND).json({ message: "User Not Found" });

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (isPasswordCorrect) {
      const token = signToken({ id: user._id.toString(), username: user.username, name: user.name });
      return res.status(httpStatus.OK).json({ token, name: user.name });
    }
    return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid Username or password" });
  } catch (e) {
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

/**
 * Handles new user registration.
 * Validates input, checks for existing users, hashes the password (DB and mock mode alike),
 * and creates the account.
 *
 * @param {Object} req - The Express request object containing name, username, and password.
 * @param {Object} res - The Express response object used to send back the creation status.
 */
const register = async (req, res) => {
  const name = req.body.name?.trim();
  const username = req.body.username?.trim();
  const password = req.body.password;
  const validationError = validateCredentials({ username, password, name }, true);
  if (validationError) return res.status(httpStatus.BAD_REQUEST).json({ message: validationError });

  // --- Mock Mode ---
  if (global.isMockMode) {
    if (mockUsers.some((u) => u.username === username)) {
      return res.status(httpStatus.FOUND).json({ message: "User already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    mockUsers.push({ name, username, password: hashedPassword });
    return res.status(httpStatus.CREATED).json({ message: "User Registered Successfully" });
  }
  // -----------------------

  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) return res.status(httpStatus.FOUND).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ name, username, password: hashedPassword });
    await newUser.save();
    res.status(httpStatus.CREATED).json({ message: "User Registered" });
  } catch (e) {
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

export { login, register, getUserHistory, addToHistory };
