import { useEffect } from "react";
import { useNavigate } from "react-router-dom"
/**
 * Authentication Wrapper / Higher-Order Component (HOC).
 * Used to enforce login protections over restricted routing areas (Dashboard, Meeting pages).
 * 
 * @param {React.Component} WrappedComponent - The core underlying react view.
 * @returns {React.Component} The HOC which implements auth-state checks before viewing.
 */
const withAuth = (WrappedComponent ) => {
    const AuthComponent = (props) => {
        const router = useNavigate();

        /**
         * Confirms the operational scope boolean of valid session tokens across current storage.
         * @returns {boolean} True if logged-in token logic exists and persists.
         */
        const isAuthenticated = () => {
            if(localStorage.getItem("token")) {
                return true;
            } 
            return false;
        }

        useEffect(() => {
            if(!isAuthenticated()) {
                router("/auth")
            }
        }, [])

        return <WrappedComponent {...props} />
    }

    return AuthComponent;
}

export default withAuth;
