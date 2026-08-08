import React from "react";
import { Box, Typography, Button } from "@mui/material";
import BrandLogo from "./BrandLogo";

/**
 * Catches render errors in the subtree beneath it so a single broken component
 * shows a recoverable message instead of a blank white screen for the whole app.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Unhandled UI error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            bgcolor: "background.default",
            color: "text.primary",
            textAlign: "center",
            p: 4,
          }}
        >
          <BrandLogo size={40} sx={{ mb: 1 }} />
          <Typography variant="h5" fontWeight="800">Something went wrong</Typography>
          <Typography color="text.secondary">
            An unexpected error occurred. Reloading usually fixes this.
          </Typography>
          <Button variant="contained" onClick={() => window.location.assign("/")}>
            Reload ZConnect
          </Button>
        </Box>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
