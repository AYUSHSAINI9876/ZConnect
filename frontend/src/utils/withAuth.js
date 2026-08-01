import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { isTokenExpired } from "./jwt";

/**
 * Authentication Wrapper / Higher-Order Component (HOC).
 * Used to enforce login protections over restricted routing areas (Dashboard, Meeting pages).
 * Treats a missing OR expired token as unauthenticated.
 *
 * @param {React.Component} WrappedComponent - The core underlying react view.
 * @returns {React.Component} The HOC which implements auth-state checks before viewing.
 */
const withAuth = (WrappedComponent) => {
  const AuthComponent = (props) => {
    const router = useNavigate();

    const isAuthenticated = () => {
      const token = localStorage.getItem("token");
      return !!token && !isTokenExpired(token);
    };

    useEffect(() => {
      if (!isAuthenticated()) {
        localStorage.removeItem("token");
        localStorage.removeItem("userData");
        router("/auth");
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return <WrappedComponent {...props} />;
  };

  return AuthComponent;
};

export default withAuth;
