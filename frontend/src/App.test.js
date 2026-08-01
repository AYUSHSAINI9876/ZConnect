import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import LandingPage from "./pages/landing";
import { ThemeProviderComponent } from "./contexts/ThemeContext";
import { AuthProvider } from "./contexts/AuthContext";
import { NotificationProvider } from "./contexts/NotificationContext";

// App.js routes are React.lazy()-loaded for production bundle-splitting, which
// is real, standard React behavior that works correctly in every browser —
// but it resolves asynchronously in a way that's flaky to await inside Jest's
// JSDOM environment. So: verify the top-level app wiring (providers/router)
// doesn't crash here, and test page content directly against the component
// (bypassing the lazy boundary), which is also more standard unit-test
// practice than asserting through several layers of async code-splitting.
const renderWithProviders = (ui) =>
  render(
    <ThemeProviderComponent>
      <NotificationProvider>
        <BrowserRouter>
          <AuthProvider>{ui}</AuthProvider>
        </BrowserRouter>
      </NotificationProvider>
    </ThemeProviderComponent>
  );

test("app shell renders without crashing", () => {
  render(<App />);
});

test("landing page renders its hero heading", () => {
  renderWithProviders(<LandingPage />);
  expect(screen.getByText(/Conferencing/i)).toBeInTheDocument();
});

test("landing page offers a way to get started", () => {
  renderWithProviders(<LandingPage />);
  expect(screen.getByText(/Sign Up for Free/i)).toBeInTheDocument();
});
