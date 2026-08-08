import axios from "axios";
import httpStatus from "http-status";
import { createContext, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import server from "../environment";
import { isTokenExpired } from "../utils/jwt";

export const AuthContext = createContext({});

const client = axios.create({
  baseURL: `${server}/api/v1/users`,
});

// Attach the bearer token to every outgoing request automatically.
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Provides an authentication context for the application.
 * Manages user data state, handles async API calls for login, register, getting user history, and adding to history.
 * Automatically attaches JWTs to requests and logs the user out if the server ever rejects the token (401).
 *
 * @param {Object} props - Contains the standard react children elements wrapped by this provider.
 * @returns {React.Component} AuthContext.Provider wrapping its children.
 */
export const AuthProvider = ({ children }) => {
  const [userData, setUserData] = useState(() => {
    const token = localStorage.getItem("token");
    const storedData = localStorage.getItem("userData");
    if (!token || isTokenExpired(token) || !storedData) return null;
    return JSON.parse(storedData);
  });
  const [initializing, setInitializing] = useState(true);
  const router = useNavigate();

  const clearSession = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("userData");
    setUserData(null);
  }, []);

  const handleLogout = useCallback(
    (message) => {
      clearSession();
      router("/auth", message ? { state: { message } } : undefined);
    },
    [clearSession, router]
  );

  // Respond to any 401 from the API by forcing a clean logout (expired/invalid token).
  // Login and OTP endpoints are excluded: a wrong password or wrong code also
  // returns 401, but that's ordinary form feedback, not an expired session.
  useEffect(() => {
    const authFlowPaths = ["/login", "/verify-otp", "/resend-otp"];
    const interceptorId = client.interceptors.response.use(
      (response) => response,
      (error) => {
        const url = error.config?.url || "";
        const isAuthFlow = authFlowPaths.some((p) => url.endsWith(p));
        if (error.response?.status === httpStatus.UNAUTHORIZED && !isAuthFlow) {
          clearSession();
        }
        return Promise.reject(error);
      }
    );
    return () => client.interceptors.response.eject(interceptorId);
  }, [clearSession]);

  // On mount, proactively drop an already-expired token so guards don't briefly
  // treat a stale session as valid.
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token && isTokenExpired(token)) {
      clearSession();
    }
    setInitializing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Registers a new user account by sending user details to the backend API.
   *
   * @param {string} name - Full name of the user.
   * @param {string} username - Chosen username.
   * @param {string} password - User's chosen password.
   * @returns {string} Success message if registration is complete.
   */
  const handleRegister = async (name, username, password, email) => {
    try {
      let request = await client.post("/register", { name, username, password, email });
      if (request.status === httpStatus.CREATED) {
        return request.data.message;
      }
    } catch (err) {
      throw err;
    }
  };

  /**
   * Persists a completed login and routes into the app.
   */
  const completeLogin = useCallback(
    (token, name) => {
      localStorage.setItem("token", token);
      const data = { name };
      localStorage.setItem("userData", JSON.stringify(data));
      setUserData(data);
      router("/home");
    },
    [router]
  );

  /**
   * Step 1 of login: verifies the password.
   *
   * Accounts with an email on file get a one-time code emailed and this returns
   * `{ otpRequired: true, ... }` so the UI can show the code screen. Accounts
   * without an email are logged straight in.
   *
   * @param {string} username - The user's account username.
   * @param {string} password - The user's account password.
   * @returns {Promise<{otpRequired: boolean, otpToken?: string, maskedEmail?: string}>}
   */
  const handleLogin = async (username, password) => {
    const request = await client.post("/login", { username, password });

    if (request.data.otpRequired) {
      return {
        otpRequired: true,
        otpToken: request.data.otpToken,
        maskedEmail: request.data.maskedEmail,
      };
    }

    completeLogin(request.data.token, request.data.name);
    return { otpRequired: false };
  };

  /**
   * Step 2 of login: exchanges the emailed code for a real session token.
   *
   * @param {string} otpToken - Pending-login token from handleLogin.
   * @param {string} code - The 6-digit code the user received.
   */
  const verifyOtp = async (otpToken, code) => {
    const request = await client.post("/verify-otp", { otpToken, code });
    completeLogin(request.data.token, request.data.name);
  };

  /**
   * Requests a fresh code for an in-progress login.
   *
   * @param {string} otpToken - Pending-login token from handleLogin.
   * @returns {Promise<{otpToken: string, maskedEmail: string, message: string}>}
   */
  const resendOtp = async (otpToken) => {
    const request = await client.post("/resend-otp", { otpToken });
    return request.data;
  };

  /**
   * Logs out the user.
   * Cleans up valid tokens and user data from localStorage and resets application state before routing to the Authentication page.
   */
  const handleLogoutClick = () => handleLogout();

  /**
   * Fetches the user's entire meeting history.
   *
   * @returns {Array} An array of objects detailing past meetings.
   */
  const getHistoryOfUser = async () => {
    try {
      let request = await client.get("/get_all_activity");
      return request.data;
    } catch (err) {
      throw err;
    }
  };

  /**
   * Adds a newly joined or created meeting code to the user's meeting history via the backend API.
   *
   * @param {string} meetingCode - The unique identifier/code of the meeting joined.
   * @returns {Object} The API request response.
   */
  const addToUserHistory = async (meetingCode) => {
    try {
      let request = await client.post("/add_to_activity", { meeting_code: meetingCode });
      return request;
    } catch (e) {
      throw e;
    }
  };

  const data = {
    userData,
    setUserData,
    initializing,
    addToUserHistory,
    getHistoryOfUser,
    handleRegister,
    handleLogin,
    verifyOtp,
    resendOtp,
    handleLogout: handleLogoutClick,
  };
  return <AuthContext.Provider value={data}> {children} </AuthContext.Provider>;
};
