/**
 * Decodes a JWT's payload without verifying its signature. This is purely for
 * client-side UX (e.g. proactively logging out an expired token) — the server
 * is always the source of truth and re-verifies the signature on every request.
 *
 * @param {string} token
 * @returns {Object|null} the decoded payload, or null if the token is malformed.
 */
export const decodeJwtPayload = (token) => {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
};

/**
 * @param {string} token
 * @returns {boolean} true if the token is missing, malformed, or past its exp claim.
 */
export const isTokenExpired = (token) => {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return true;
  return Date.now() >= payload.exp * 1000;
};
