import sgMail from "@sendgrid/mail";
import { OTP_EXPIRY_MINUTES } from "../utils/otp.js";

let configured = false;

/**
 * Lazily configures the SendGrid client. Called on first send rather than at
 * import time so the server can still boot (and run in dev/mock mode) when no
 * API key is present.
 *
 * @returns {boolean} true if SendGrid is usable
 */
const ensureConfigured = () => {
  const key = process.env.SENDGRID_API_KEY;
  if (!key) return false;
  if (!configured) {
    sgMail.setApiKey(key);
    configured = true;
  }
  return true;
};

/**
 * Branded HTML email for the login verification code.
 *
 * Written with table layout and inline styles on purpose: Gmail, Outlook and
 * most mobile clients strip <style> blocks and don't support flex/grid, so
 * anything fancier degrades badly. The code is also repeated in the plain-text
 * part for clients that block HTML entirely.
 *
 * @param {string} name - recipient's display name
 * @param {string} code - the 6-digit OTP
 * @returns {string} full HTML document
 */
const buildOtpEmailHtml = (name, code) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Your ZConnect verification code</title>
</head>
<body style="margin:0;padding:0;background-color:#0d1117;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <!-- Preview text shown in the inbox list, hidden in the body -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    Your ZConnect verification code is ${code}. It expires in ${OTP_EXPIRY_MINUTES} minutes.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0d1117;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#161b22;border:1px solid #30363d;border-radius:16px;overflow:hidden;">

          <!-- Brand header -->
          <tr>
            <td align="center" style="background:linear-gradient(135deg,#0b5cff 0%,#00d2ff 100%);background-color:#0b5cff;padding:32px 24px;">
              <div style="font-size:26px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">ZConnect</div>
              <div style="font-size:13px;color:rgba(255,255,255,0.85);margin-top:4px;">Seamless Conferencing</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 32px 8px 32px;">
              <div style="font-size:19px;font-weight:700;color:#f0f6fc;margin-bottom:10px;">Verify it's you</div>
              <div style="font-size:14px;line-height:22px;color:#8b949e;">
                Hi ${name}, use this code to finish signing in to your ZConnect account.
              </div>
            </td>
          </tr>

          <!-- The code -->
          <tr>
            <td align="center" style="padding:24px 32px;">
              <div style="background-color:#0d1117;border:1px solid #30363d;border-radius:12px;padding:20px 12px;">
                <div style="font-size:34px;font-weight:700;letter-spacing:10px;color:#58a6ff;font-family:'SF Mono',SFMono-Regular,Consolas,'Liberation Mono',Menlo,monospace;">${code}</div>
              </div>
              <div style="font-size:12px;color:#8b949e;margin-top:12px;">
                Expires in ${OTP_EXPIRY_MINUTES} minutes
              </div>
            </td>
          </tr>

          <!-- Security note -->
          <tr>
            <td style="padding:0 32px 28px 32px;">
              <div style="background-color:#0d1117;border-left:3px solid #f0883e;border-radius:6px;padding:12px 14px;">
                <div style="font-size:13px;line-height:20px;color:#8b949e;">
                  <strong style="color:#f0f6fc;">Didn't try to sign in?</strong><br />
                  You can ignore this email &mdash; your account is safe and no one can sign in without this code. Consider changing your password if you keep receiving these.
                </div>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="border-top:1px solid #30363d;padding:20px 32px;">
              <div style="font-size:12px;color:#6e7681;line-height:18px;">
                This is an automated message &mdash; please don't reply.<br />
                &copy; ${new Date().getFullYear()} ZConnect
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const buildOtpEmailText = (name, code) =>
  `ZConnect - Verify it's you\n\n` +
  `Hi ${name},\n\n` +
  `Your verification code is: ${code}\n\n` +
  `It expires in ${OTP_EXPIRY_MINUTES} minutes.\n\n` +
  `Didn't try to sign in? You can ignore this email - no one can access your ` +
  `account without this code.\n\n` +
  `This is an automated message, please don't reply.`;

/**
 * Sends the login verification code.
 *
 * When SENDGRID_API_KEY is absent the code is printed to the server console
 * instead of being emailed, so local development and Mock Mode remain fully
 * testable without an email provider. That fallback is deliberately disabled
 * in production, where silently not sending would lock users out.
 *
 * @param {{ to: string, name: string, code: string }} params
 * @returns {Promise<{ delivered: boolean, transport: "sendgrid"|"console" }>}
 */
export const sendOtpEmail = async ({ to, name, code }) => {
  if (!ensureConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SENDGRID_API_KEY is not configured — cannot send verification emails");
    }
    console.warn("\n⚠️  SENDGRID_API_KEY not set — printing OTP instead of emailing.");
    console.warn(`   → ${to} : ${code}\n`);
    return { delivered: true, transport: "console" };
  }

  const from = process.env.SENDGRID_FROM_EMAIL;
  if (!from) throw new Error("SENDGRID_FROM_EMAIL is not configured");

  try {
    await sgMail.send({
      to,
      from: { email: from, name: process.env.SENDGRID_FROM_NAME || "ZConnect" },
      subject: `${code} is your ZConnect verification code`,
      text: buildOtpEmailText(name, code),
      html: buildOtpEmailHtml(name, code),
      // Open/click tracking rewrites URLs and can trip spam filters on
      // transactional mail; a login code needs deliverability, not analytics.
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
        openTracking: { enable: false },
      },
    });
    return { delivered: true, transport: "sendgrid" };
  } catch (err) {
    // SendGrid puts the actionable reason in response.body.errors, not err.message.
    const detail = err?.response?.body?.errors?.map((e) => e.message).join("; ");
    console.error("❌ SendGrid send failed:", detail || err.message);
    throw new Error(detail || "Failed to send verification email");
  }
};
