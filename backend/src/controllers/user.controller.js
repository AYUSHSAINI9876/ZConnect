import httpStatus from "http-status";
import { User } from "../models/user.model.js";
import bcrypt, { hash } from "bcrypt";

import crypto from "crypto";
import { Meeting } from "../models/meeting.model.js";
// In-memory mock storage for local dev without MongoDB
const mockUsers = [];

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
