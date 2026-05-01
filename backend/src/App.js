import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import { connectToSocket } from "./controllers/socketManager.js";
import cors from "cors";
import "dotenv/config"; // ✅ Added to load .env file

import userRoutes from "./routes/users.routes.js"; 

const app = express();
const server = createServer(app);
const io = connectToSocket(server);

app.set("port", process.env.PORT || 8000);
app.use(cors());
app.use(express.json({ limit: "40kb" }));
app.use(express.urlencoded({ limit: "40kb", extended: true }));

app.use("/api/v1/users", userRoutes);

/**
 * Starts the application server.
 * Connects to the MongoDB database first, if successful, starts up the Express server.
 * Falls back to an in-memory Mock Mode if the DB URL is missing or connection fails.
 */
const start = async () => {
    try {
        const mongoUri = process.env.MONGO_URL;
        if (!mongoUri) {
             console.warn("⚠️ MONGO_URL not found. Starting in MOCK MODE.");
             global.isMockMode = true;
        } else {
            const connectionDb = await mongoose.connect(mongoUri);
            console.log(`✅ MongoDB Connected: ${connectionDb.connection.host}`);
            global.isMockMode = false;
        }
    } catch (error) {
        console.error("❌ DB connection failed:", error.message);
        if (error.message.includes("ENOTFOUND")) {
            console.error("👉 TIP: This is a DNS issue. Check if your MongoDB Atlas cluster is active or if your network blocks SRV records.");
        } else if (error.message.includes("ETIMEDOUT")) {
            console.error("👉 TIP: Connection timed out. Ensure your IP address is whitelisted in MongoDB Atlas 'Network Access'.");
        }
        console.warn("⚠️ Starting server in MOCK MODE (In-Memory Auth). Data will not persist.");
        global.isMockMode = true;
    } finally {
        server.listen(app.get("port"), () => {
            console.log(`🚀 Server started on port ${app.get("port")}`);
            if (global.isMockMode) console.log("⚠️ MOCK MODE ENABLED: Using in-memory login logic.");
        });
    }
};

start();
