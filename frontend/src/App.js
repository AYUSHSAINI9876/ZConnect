import "./App.css";
import { Route, BrowserRouter as Router, Routes } from "react-router-dom";
import LandingPage from "./pages/landing";
import Authentication from "./pages/authentication";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProviderComponent } from "./contexts/ThemeContext";
import VideoMeetComponent from "./pages/VideoMeet";
import HomeComponent from "./pages/home";
import History from "./pages/history";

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
        <Router>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<Authentication />} />
            <Route path="/home" element={<HomeComponent />} />
            <Route path="/history" element={<History />} />
              <Route path="/:url" element={<VideoMeetComponent />} />
            </Routes>
          </AuthProvider>
        </Router>
      </ThemeProviderComponent>
    </div>
  );
}

export default App;
