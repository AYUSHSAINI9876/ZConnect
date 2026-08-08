import jwt from "jsonwebtoken";

/**
 * Verifies the `Authorization: Bearer <jwt>` header and attaches the decoded
 * payload to req.user. Rejects with 401 on missing/invalid/expired tokens.
 */
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Missing or malformed authorization token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Pending-login tokens are signed with the same secret but grant no access.
    // Without this check, someone who passed the password step but never
    // entered their emailed code could use that token as a full session.
    if (decoded.purpose === "otp") {
      return res.status(401).json({ message: "Login is not complete — verify your code first" });
    }
    req.user = decoded;
    next();
  } catch (err) {
    const message = err.name === "TokenExpiredError" ? "Session expired, please log in again" : "Invalid token";
    return res.status(401).json({ message });
  }
};

export default authMiddleware;
