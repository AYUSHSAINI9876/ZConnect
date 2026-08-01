import { Suspense, lazy } from "react";
import { Route, BrowserRouter as Router, Routes } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProviderComponent } from "./contexts/ThemeContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import ErrorBoundary from "./components/ErrorBoundary";

// Route-level code splitting: each page ships as its own chunk, so the initial
// bundle (landing page) loads and paints faster instead of pulling in the
// video-call/MUI-heavy pages up front.
const LandingPage = lazy(() => import("./pages/landing"));
const Authentication = lazy(() => import("./pages/authentication"));
const VideoMeetComponent = lazy(() => import("./pages/VideoMeet"));
const HomeComponent = lazy(() => import("./pages/home"));
const History = lazy(() => import("./pages/history"));

const RouteFallback = () => (
  <Box
    sx={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      bgcolor: "background.default",
    }}
  >
    <CircularProgress />
  </Box>
);

/**
 * The Root React Application Container component.
 * Responsible for initiating structural integrations like ThemeProvider context, AuthProvider behaviors,
 * and mapping Route paths to all major application navigation flows safely.
 *
 * @returns {JSX.Element} Application core component architecture layout.
 */
function App() {
  return (
    <div className="App">
      <ThemeProviderComponent>
        <ErrorBoundary>
          <NotificationProvider>
            <Router>
              <AuthProvider>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/auth" element={<Authentication />} />
                    <Route path="/home" element={<HomeComponent />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/:url" element={<VideoMeetComponent />} />
                  </Routes>
                </Suspense>
              </AuthProvider>
            </Router>
          </NotificationProvider>
        </ErrorBoundary>
      </ThemeProviderComponent>
    </div>
  );
}

export default App;
