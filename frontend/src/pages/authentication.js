import * as React from "react";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { AuthContext } from "../contexts/AuthContext";
import { Snackbar, IconButton, InputAdornment, CircularProgress, Link } from "@mui/material";
import { Visibility, VisibilityOff, ArrowBack } from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useNotification } from "../contexts/NotificationContext";
import OtpInput from "../components/OtpInput";
import BrandLogo from "../components/BrandLogo";

/**
 * A form field with its label sitting above the input rather than floating
 * inside it — keeps the column scannable and the labels always readable.
 */
const Field = ({ label, children }) => (
  <Box sx={{ mb: 2.5 }}>
    <Typography
      component="label"
      sx={{ display: "block", mb: 0.75, fontSize: "0.875rem", fontWeight: 600, color: "text.primary" }}
    >
      {label}
    </Typography>
    {children}
  </Box>
);

const inputSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "10px",
    bgcolor: "background.paper",
    fontSize: "0.95rem",
  },
};

/**
 * The Authentication View.
 *
 * Two stages share one screen: credentials (login or register), then the
 * emailed one-time code when the account has 2FA. Layout is a single
 * left-aligned column so the eye tracks straight down to the primary action.
 *
 * @returns {JSX.Element}
 */
export default function Authentication() {
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [formState, setFormState] = React.useState(0); // 0 = Login, 1 = Register
  const [open, setOpen] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const [isLoading, setIsLoading] = React.useState(false);

  // --- Two-factor step ---
  const [otpStep, setOtpStep] = React.useState(false);
  const [otpToken, setOtpToken] = React.useState("");
  const [maskedEmail, setMaskedEmail] = React.useState("");
  const [code, setCode] = React.useState("");
  const [resendIn, setResendIn] = React.useState(0);

  const { handleRegister, handleLogin, verifyOtp, resendOtp } = React.useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useNotification();

  // If we were redirected here (e.g. an expired session), surface why.
  React.useEffect(() => {
    if (location.state?.message) {
      notify(location.state.message, "warning");
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown that gates the "Resend code" link.
  React.useEffect(() => {
    if (resendIn <= 0) return;
    const id = setInterval(() => setResendIn((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => clearInterval(id);
  }, [resendIn]);

  /**
   * Runs login or registration depending on the active tab, and hands off to
   * the OTP stage when the server asks for a code.
   */
  const handleAuth = async () => {
    if (!username || !password || (formState === 1 && (!name || !email))) {
      setError("Please fill in all required fields.");
      return;
    }
    if (formState === 1 && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      if (formState === 0) {
        const result = await handleLogin(username, password);
        if (result?.otpRequired) {
          setOtpToken(result.otpToken);
          setMaskedEmail(result.maskedEmail);
          setCode("");
          setOtpStep(true);
          setResendIn(60);
        }
      } else {
        const result = await handleRegister(name, username, password, email);
        setMessage(result || "Registration successful!");
        setOpen(true);
        setFormState(0);
        setPassword("");
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "An unexpected error occurred. Please check your network connection.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Sends the code back to the server. On success AuthContext stores the real
   * session token and routes into the app.
   */
  const handleVerify = async (submitted) => {
    const value = (submitted || code).trim();
    if (value.length !== 6) {
      setError("Please enter all 6 digits.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      await verifyOtp(otpToken, value);
    } catch (err) {
      const data = err.response?.data;
      setError(data?.message || "Couldn't verify that code. Please try again.");
      setCode("");
      // Unrecoverable (expired / too many tries) — return to the password form
      // rather than leaving them stuck on a dead code screen.
      if (data?.restart) {
        setOtpStep(false);
        setOtpToken("");
        setPassword("");
        notify(data.message, "warning");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendIn > 0) return;
    setError("");
    try {
      const data = await resendOtp(otpToken);
      setOtpToken(data.otpToken);
      setMaskedEmail(data.maskedEmail);
      setCode("");
      setResendIn(60);
      notify(data.message || "A new code is on its way.", "success");
    } catch (err) {
      const data = err.response?.data;
      if (data?.retryAfter) setResendIn(data.retryAfter);
      if (data?.restart) {
        setOtpStep(false);
        setOtpToken("");
      }
      notify(data?.message || "Couldn't resend the code.", "error");
    }
  };

  const backToLogin = () => {
    setOtpStep(false);
    setOtpToken("");
    setCode("");
    setError("");
    setPassword("");
  };

  const switchMode = (next) => {
    setFormState(next);
    setError("");
    setPassword("");
  };

  return (
    <>
      <Box
        sx={{
          minHeight: "100vh",
          bgcolor: "background.default",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: 3,
          py: 6,
        }}
      >
        <Box sx={{ width: "100%", maxWidth: 420 }}>
          <BrandLogo size={38} onClick={() => navigate("/")} sx={{ mb: 4 }} />

          {otpStep ? (
            /* ---------------- Two-factor verification ---------------- */
            <>
              <Typography variant="h4" fontWeight="800" sx={{ mb: 1, letterSpacing: "-0.02em" }}>
                Verify OTP
              </Typography>
              <Typography variant="body2" color="primary" sx={{ mb: 4 }}>
                We've sent a 6-digit code to <b>{maskedEmail}</b>. Enter it below to continue.
              </Typography>

              <OtpInput
                value={code}
                onChange={setCode}
                onComplete={(full) => handleVerify(full)}
                disabled={isLoading}
                error={!!error}
              />

              {error && (
                <Typography color="error" variant="body2" sx={{ mt: 2 }}>
                  {error}
                </Typography>
              )}

              <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 3, flexWrap: "wrap" }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => handleVerify()}
                  disabled={isLoading || code.length !== 6}
                  sx={{ px: 4, py: 1.25, borderRadius: "10px", minWidth: 140 }}
                >
                  {isLoading ? "Verifying…" : "Verify OTP"}
                </Button>
                <Typography variant="body2" color="text.secondary">
                  Didn't receive the OTP?{" "}
                  {resendIn > 0 ? (
                    <b>Resend in {resendIn}s</b>
                  ) : (
                    <Link component="button" type="button" onClick={handleResend} underline="hover" fontWeight={700}>
                      Resend
                    </Link>
                  )}
                </Typography>
              </Box>

              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2 }}>
                Check your <b>spam folder</b> if it hasn't arrived within a minute.
              </Typography>

              <Button startIcon={<ArrowBack />} onClick={backToLogin} size="small" color="inherit" sx={{ mt: 3, ml: -1 }}>
                Back to login
              </Button>
            </>
          ) : (
            /* ---------------- Login / Register ---------------- */
            <>
              <Typography variant="h4" fontWeight="800" sx={{ mb: 1, letterSpacing: "-0.02em" }}>
                {formState === 0 ? "Login" : "Sign-Up"}
              </Typography>
              <Typography variant="body2" color="primary" sx={{ mb: 4 }}>
                {formState === 0
                  ? "We'll send an OTP to your email for verification."
                  : "Create your account — we'll verify your email with an OTP."}
              </Typography>

              <Box component="form" noValidate onSubmit={(e) => e.preventDefault()}>
                {formState === 1 && (
                  <Field label="Full Name">
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="Ayush Saini"
                      value={name}
                      autoFocus
                      onChange={(e) => setName(e.target.value)}
                      sx={inputSx}
                    />
                  </Field>
                )}

                {formState === 1 && (
                  <Field label="Email Id">
                    <TextField
                      fullWidth
                      size="small"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      sx={inputSx}
                    />
                  </Field>
                )}

                <Field label="Username">
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="ayush_saini"
                    value={username}
                    autoFocus={formState === 0}
                    onChange={(e) => setUsername(e.target.value)}
                    sx={inputSx}
                  />
                </Field>

                <Field label="Password">
                  <TextField
                    fullWidth
                    size="small"
                    type={showPassword ? "text" : "password"}
                    placeholder={formState === 1 ? "At least 8 characters" : "••••••••"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAuth()}
                    sx={inputSx}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword(!showPassword)}
                            edge="end"
                            size="small"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                          >
                            {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                </Field>

                {error && (
                  <Typography color="error" variant="body2" sx={{ mb: 2 }}>
                    {error}
                  </Typography>
                )}

                <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap", mt: 1 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={handleAuth}
                    disabled={isLoading}
                    sx={{ px: 4, py: 1.25, borderRadius: "10px", minWidth: 140 }}
                  >
                    {isLoading ? (
                      <>
                        <CircularProgress size={16} color="inherit" sx={{ mr: 1 }} />
                        Sending…
                      </>
                    ) : formState === 0 ? (
                      "Login"
                    ) : (
                      "Sign Up"
                    )}
                  </Button>
                  <Typography variant="body2" color="text.secondary">
                    Didn't receive the OTP? Check your <b>spam folder</b>.
                  </Typography>
                </Box>

                <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
                  {formState === 0 ? "Don't have an account? " : "Already have an account? "}
                  <Link
                    component="button"
                    type="button"
                    onClick={() => switchMode(formState === 0 ? 1 : 0)}
                    underline="hover"
                    fontWeight={700}
                  >
                    {formState === 0 ? "Sign Up" : "Login"}
                  </Link>
                </Typography>

                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 3 }}>
                  By continuing, you agree to ZConnect's Terms of Service and Privacy Policy.
                </Typography>
              </Box>
            </>
          )}
        </Box>
      </Box>

      <Snackbar open={open} autoHideDuration={4000} onClose={() => setOpen(false)} message={message} />
    </>
  );
}
