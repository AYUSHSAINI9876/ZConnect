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
    req.user = decoded;
    next();
  } catch (err) {
    const message = err.name === "TokenExpiredError" ? "Session expired, please log in again" : "Invalid token";
    return res.status(401).json({ message });
  }
};

export default authMiddleware;
