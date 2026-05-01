import axios from "axios";
import httpStatus from "http-status";
import { createContext, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import server from "../environment";

export const AuthContext = createContext({});

const client = axios.create({
  baseURL: `${server}/api/v1/users`,
});

/**
 * Provides an authentication context for the application.
 * Manages user data state, handles async API calls for login, register, getting user history, and adding to history.
 * 
 * @param {Object} props - Contains the standard react children elements wrapped by this provider.
 * @returns {React.Component} AuthContext.Provider wrapping its children.
 */
export const AuthProvider = ({ children }) => {
  const [userData, setUserData] = useState(() => {
    // ✅ Synchronous initialization to prevent flicker
    const storedData = localStorage.getItem("userData");
    return storedData ? JSON.parse(storedData) : null;
  });
  const router = useNavigate();

  /**
   * Registers a new user account by sending user details to the backend API.
   * 
   * @param {string} name - Full name of the user.
   * @param {string} username - Chosen username.
   * @param {string} password - User's chosen password.
   * @returns {string} Success message if registration is complete.
   */
  const handleRegister = async (name, username, password) => {
    try {
      let request = await client.post("/register", {
        name: name,
        username: username,
        password: password,
      });

      if (request.status === httpStatus.CREATED) {
        return request.data.message;
      }
    } catch (err) {
      throw err;
    }
  };

  /**
   * Authenticates the user with the backend API.
   * Upon successful authentication, it stores the response JWT token into localStorage.
   * Updates application state and routes to the home page.
   * 
   * @param {string} username - The user's account username.
   * @param {string} password - The user's account password.
   */
  const handleLogin = async (username, password) => {
    try {
      let request = await client.post("/login", {
        username: username,
        password: password,
      });

      if (request.status === httpStatus.OK) {
        localStorage.setItem("token", request.data.token);
        const data = { name: request.data.name };
        localStorage.setItem("userData", JSON.stringify(data));
        setUserData(data);
        router("/home");
      }
    } catch (err) {
      throw err;
    }
  };

  /**
   * Logs out the user.
   * Cleans up valid tokens and user data from localStorage and resets application state before routing to the Authentication page.
   */
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userData");
    setUserData(null);
    router("/auth");
  };

  /**
   * Fetches the user's entire meeting history.
   * Authorizes the backend API request using the stored token.
   * 
   * @returns {Array} An array of objects detailing past meetings.
   */
  const getHistoryOfUser = async () => {
    try {
      let request = await client.get("/get_all_activity", {
        params: {
          token: localStorage.getItem("token"),
        },
      });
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
      let request = await client.post("/add_to_activity", {
        token: localStorage.getItem("token"),
        meeting_code: meetingCode,
      });
      return request;
    } catch (e) {
      throw e;
    }
  };

  const data = {
    userData,
    setUserData,
    addToUserHistory,
    getHistoryOfUser,
    handleRegister,
    handleLogin,
    handleLogout, // ✅ Unified logout
  };
  return <AuthContext.Provider value={data}> {children} </AuthContext.Provider>;
};
