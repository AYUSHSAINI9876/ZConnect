import httpStatus from "http-status";
import { User } from "../models/user.model.js";
import bcrypt, { hash } from "bcrypt";

import crypto from "crypto";
import { Meeting } from "../models/meeting.model.js";
// In-memory mock storage for local dev without MongoDB
const mockUsers = [];

/**
 * Handles user login.
 * Verifies credentials, checks for mock testing mode, and authenticates by comparing passwords using bcrypt.
 * Generates and returns a secure token upon successful login.
 * 
 * @param {Object} req - The Express request object containing username and password in the body.
 * @param {Object} res - The Express response object used to send back statuses and JSON data.
 */
const login = async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: "Please Provide credentials" });

    // --- Mock Mode Check ---
    if (global.isMockMode) {
        const user = mockUsers.find(u => u.username === username && u.password === password);
        if (!user) return res.status(httpStatus.NOT_FOUND).json({ message: "User Not Found" });
        
        const token = crypto.randomBytes(20).toString("hex");
        user.token = token;
        return res.status(httpStatus.OK).json({ token: token, name: user.name });
    }
    // -----------------------

    try {
        const user = await User.findOne({ username });
        if (!user) return res.status(httpStatus.NOT_FOUND).json({ message: "User Not Found" });

        let isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (isPasswordCorrect) {
            let token = crypto.randomBytes(20).toString("hex");
            user.token = token;
            await user.save();
            return res.status(httpStatus.OK).json({ token: token, name: user.name });
        } else {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid Username or password" });
        }
    } catch (e) {
        return res.status(500).json({ message: `Something went wrong ${e}` });
    }
};

/**
 * Handles new user registration.
 * Checks if the user already exists, handles mock mode testing, and hashes the new user's password.
 * Saves the new user to the database if validation succeeds.
 * 
 * @param {Object} req - The Express request object containing name, username, and password.
 * @param {Object} res - The Express response object used to send back the creation status.
 */
const register = async (req, res) => {
    const { name, username, password } = req.body;

    // --- Mock Mode Check ---
    if (global.isMockMode) {
        if (mockUsers.some(u => u.username === username)) {
            return res.status(httpStatus.FOUND).json({ message: "User already exists" });
        }
        mockUsers.push({ name, username, password }); // Store plain for easy mock testing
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
        res.status(500).json({ message: `Something went wrong: ${e.message}` });
    }
};

/**
 * Retrieves the meeting history of a specific user.
 * Finds the corresponding user by their token and fetches all associated meeting codes.
 * Returns an empty history in mock mode.
 * 
 * @param {Object} req - The Express request object containing the user's token in query parameters.
 * @param {Object} res - The Express response object used to return the list of meetings.
 */
const getUserHistory = async (req, res) => {
    const { token } = req.query;

    if (global.isMockMode) return res.json([]); // Return empty history in mock mode

    try {
        const user = await User.findOne({ token: token });
        const meetings = await Meeting.find({ user_id: user.username });
        res.json(meetings);
    } catch (e) {
        res.json({ message: `Something went wrong ${e}` });
    }
};

/**
 * Adds a new meeting to a user's meeting history.
 * Authenticates the user via token and saves the new meeting code against their account.
 * 
 * @param {Object} req - The Express request object containing the token and meeting_code in the body.
 * @param {Object} res - The Express response object used to acknowledge the successful save.
 */
const addToHistory = async (req, res) => {
    const { token, meeting_code } = req.body;

    if (global.isMockMode) return res.status(httpStatus.CREATED).json({ message: "Mock saved" });

    try {
        const user = await User.findOne({ token: token });
        const newMeeting = new Meeting({ user_id: user.username, meetingCode: meeting_code });
        await newMeeting.save();
        res.status(httpStatus.CREATED).json({ message: "Added code to history" });
    } catch (e) {
        res.json({ message: `Something went wrong ${e}` });
    }
};

export { login, register, getUserHistory, addToHistory };
