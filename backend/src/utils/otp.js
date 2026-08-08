import crypto from "crypto";
import bcrypt from "bcrypt";

export const OTP_LENGTH = 6;
export const OTP_EXPIRY_MINUTES = Number(process.env.OTP_EXPIRY_MINUTES) || 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

/**
 * Generates a cryptographically random numeric OTP.
 * Uses crypto.randomInt (not Math.random) so codes aren't predictable from
 * prior outputs — important because this is an authentication factor.
 *
 * @returns {string} a zero-padded 6-digit code, e.g. "038291"
 */
export const generateOtp = () =>
  String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");

/**
 * @param {string} code
 * @returns {Promise<string>} bcrypt hash of the code
 */
export const hashOtp = (code) => bcrypt.hash(code, 10);

/**
 * @param {string} code - user-supplied code
 * @param {string} codeHash - stored hash
 * @returns {Promise<boolean>}
 */
export const verifyOtpHash = (code, codeHash) => bcrypt.compare(code, codeHash);

/**
 * @returns {Date} the moment the freshly-created code should stop being valid
 */
export const otpExpiryDate = () => new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

/**
 * Partially hides an email for display, so the UI can confirm *which* inbox
 * to check without exposing the full address to a bystander.
 * e.g. "ayushkumarsiani@gmail.com" -> "ay***********ni@gmail.com"
 *
 * @param {string} email
 * @returns {string}
 */
export const maskEmail = (email) => {
  if (!email || !email.includes("@")) return "your email";
  const [local, domain] = email.split("@");
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  const visible = local.length <= 4 ? 1 : 2;
  return `${local.slice(0, visible)}${"*".repeat(Math.max(3, local.length - visible * 2))}${local.slice(-visible)}@${domain}`;
};
