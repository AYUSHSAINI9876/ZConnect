import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  addToHistory,
  getUserHistory,
  login,
  register,
  verifyOtp,
  resendOtp,
} from "../controllers/user.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";

const router = Router();

// Slows down brute-force login/registration attempts without affecting normal usage.
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in a few minutes." },
});

// A 6-digit code is only 1,000,000 possibilities, so the per-code attempt
// ceiling is backed by a per-IP ceiling too.
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many verification attempts. Please try again later." },
});

// Guards against using resend to flood someone's inbox (the controller also
// enforces a per-account cooldown).
const otpResendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many code requests. Please try again later." },
});

router.route("/login").post(authRateLimiter, login);
router.route("/register").post(authRateLimiter, register);
router.route("/verify-otp").post(otpVerifyLimiter, verifyOtp);
router.route("/resend-otp").post(otpResendLimiter, resendOtp);
router.route("/add_to_activity").post(authMiddleware, addToHistory);
router.route("/get_all_activity").get(authMiddleware, getUserHistory);

export default router;
