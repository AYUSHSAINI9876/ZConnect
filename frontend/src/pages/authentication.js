import * as React from "react";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import { AuthContext } from "../contexts/AuthContext";
import { Snackbar, IconButton, InputAdornment, CircularProgress } from "@mui/material";
import { Visibility, VisibilityOff, LockOutlined, PersonOutline, BadgeOutlined } from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useNotification } from "../contexts/NotificationContext";

/**
 * The Authentication View Component.
 * Presents a responsive split-form structure for logging in or creating a new account.
 * Features form validation and loading state visual indications.
 * 
 * @returns {JSX.Element} A Material UI grid page layout comprising auth forms.
 */
export default function Authentication() {
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [formState, setFormState] = React.useState(0); // 0 for Login, 1 for Register
  const [open, setOpen] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  
  const [isLoading, setIsLoading] = React.useState(false);
  
  const { handleRegister, handleLogin } = React.useContext(AuthContext);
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

  /**
   * Executes the respective authentication action (login or register) based on the form state.
   * Processes form validations sequentially before delegating login/register tasks to AuthContext.
   */
  const handleAuth = async () => {
    if (!username || !password || (formState === 1 && !name)) {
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
        await handleLogin(username, password);
      } else {
        const result = await handleRegister(name, username, password);
        setMessage(result || "Registration successful!");
        setOpen(true);
        setFormState(0);
        setPassword("");
      }
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.message || err.message || "An unexpected error occurred. Please check your network connection.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Grid container component="main" sx={{ height: "100vh", bgcolor: 'background.default' }}>
        <Grid item xs={12} display="flex" alignItems="center" justifyContent="center">
          <Paper 
            elevation={24} 
            sx={{ 
              p: 4, 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              width: '100%', 
              maxWidth: '450px',
              borderRadius: '20px',
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: 24,
            }}
          >
            <Box sx={{ mb: 4, textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="800" color="primary" gutterBottom>
                ZConnect
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {formState === 0 ? "Welcome back! Please login to your account." : "Create a new account to get started."}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', width: '100%', mb: 3, border: '1px solid #30363d', borderRadius: '12px', p: 0.5 }}>
              <Button
                fullWidth
                variant={formState === 0 ? "contained" : "text"}
                onClick={() => setFormState(0)}
                sx={{ borderRadius: '10px' }}
              >
                Login
              </Button>
              <Button
                fullWidth
                variant={formState === 1 ? "contained" : "text"}
                onClick={() => setFormState(1)}
                sx={{ borderRadius: '10px' }}
              >
                Register
              </Button>
            </Box>

            <Box component="form" noValidate sx={{ width: '100%' }}>
              {formState === 1 && (
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="name"
                  label="Full Name"
                  name="name"
                  value={name}
                  autoFocus
                  onChange={(e) => setName(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <BadgeOutlined color="action" />
                      </InputAdornment>
                    ),
                  }}
                />
              )}

              <TextField
                margin="normal"
                required
                fullWidth
                id="username"
                label="Username"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonOutline color="action" />
                    </InputAdornment>
                  ),
                }}
              />

              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Password"
                type={showPassword ? "text" : "password"}
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                helperText={formState === 1 ? "Minimum 8 characters" : " "}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlined color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              {error && (
                <Typography color="error" variant="body2" sx={{ mt: 1, textAlign: 'center' }}>
                  {error}
                </Typography>
              )}

              <Button
                type="button"
                fullWidth
                variant="contained"
                size="large"
                sx={{ mt: 4, mb: 2, py: 1.5, fontSize: '1rem' }}
                onClick={handleAuth}
                disabled={isLoading}
              >
                {isLoading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  formState === 0 ? "Sign In" : "Create Account"
                )}
              </Button>

              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  By continuing, you agree to ZConnect's Terms of Service and Privacy Policy.
                </Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>
      <Snackbar 
        open={open} 
        autoHideDuration={4000} 
        onClose={() => setOpen(false)}
        message={message} 
      />
    </>
  );
}
