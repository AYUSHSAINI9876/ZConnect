// Always driven by REACT_APP_BASE_URL (set per-environment via .env locally, or
// via your hosting provider's dashboard in production — e.g. Vercel project
// settings). Falls back to the local dev backend if it's unset.
const server = process.env.REACT_APP_BASE_URL || "http://localhost:8000";

export default server;
