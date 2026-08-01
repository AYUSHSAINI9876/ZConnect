import React, { useContext, useState } from "react";
import withAuth from "../utils/withAuth";
import { useNavigate } from "react-router-dom";
import { 
  Button, 
  IconButton, 
  TextField, 
  Box, 
  Typography, 
  Container, 
  Grid, 
  Paper,
  Avatar,
  Divider,
  Tooltip,
  Modal, // ✅ Added Modal
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Switch,
  Chip
} from "@mui/material";
import { 
  Restore as RestoreIcon, 
  Logout as LogoutIcon, 
  VideoCall as VideoCallIcon, 
  Keyboard as KeyboardIcon,
  HelpOutline,
  SettingsOutlined,
  CalendarMonth,
  Security,
  Palette,
  Notifications
} from "@mui/icons-material";
import { AuthContext } from "../contexts/AuthContext";
import { ThemeContext } from "../contexts/ThemeContext";
import { useNotification } from "../contexts/NotificationContext";
import { generateMeetingCode } from "../utils/meetingCode";

/**
 * The core Home/Dashboard page for logged-in users.
 * Acts as the centralized hub offering meeting schedules, options to create brand new video calls, 
 * or quickly join a session directly via a typed meeting code. Also features modal management for Settings, Profile, etc.
 * 
 * @returns {JSX.Element} The complex Home responsive application UI.
 */
function HomeComponent() {
  const navigate = useNavigate();
  const [meetingCode, setMeetingCode] = useState("");
  const { addToUserHistory, handleLogout, userData } = useContext(AuthContext); // ✅ Use handleLogout and userData from context
  const { notify } = useNotification();

  const [openLearnMore, setOpenLearnMore] = useState(false);
  const [openSettings, setOpenSettings] = useState(false);
  const [openProfile, setOpenProfile] = useState(false); // ✅ Added Profile state

  // ✅ Functional Settings State
  const { themeMode, setThemeMode } = useContext(ThemeContext);
  const [notifications, setNotifications] = useState(true);

  const name = userData?.name || "User";
  const initials = name.charAt(0).toUpperCase();

  /**
   * Validates target meeting code, attaches it to the user's history using AuthContext hook,
   * and subsequently routes the active browser session into that Meeting Video Lobby.
   * History-save failures are non-fatal — the user should still be able to join the call.
   */
  const handleJoinVideoCall = async () => {
    if (!meetingCode) return;
    try {
      await addToUserHistory(meetingCode);
    } catch (err) {
      notify("Couldn't save this to your history, joining anyway…", "warning");
    }
    navigate(`/${meetingCode}`);
  };

  /**
   * Generates a cryptographically random, Meet-style meeting code (e.g. abc-defgh-ijk)
   * and routes the person directly into a newly initiated meeting session.
   */
  const handleNewMeeting = () => {
    navigate(`/${generateMeetingCode()}`);
  };

  const modalStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: 400,
    bgcolor: 'background.paper',
    border: themeMode ? '1px solid #30363d' : '1px solid #e0e0e0',
    boxShadow: 24,
    p: 4,
    borderRadius: '16px',
    color: 'text.primary'
  };

  return (
    <>
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', color: 'text.primary' }}>
        {/* Modern Navbar */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          px: 4, 
          py: 2, 
          borderBottom: themeMode ? '1px solid #30363d' : '1px solid #e0e0e0',
          background: themeMode ? 'rgba(13, 17, 23, 0.8)' : 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(10px)',
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}>
          <Typography variant="h5" fontWeight="800" color="primary" sx={{ cursor: 'pointer' }} onClick={() => navigate("/")}>
            ZConnect
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Tooltip title="Meeting History">
              <IconButton onClick={() => navigate("/history")} color="inherit">
                <RestoreIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Logout">
              <IconButton onClick={handleLogout} color="error">
                <LogoutIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="View Profile">
              <Avatar
                onClick={() => setOpenProfile(true)}
                sx={{ 
                  bgcolor: 'primary.main', 
                  fontWeight: 'bold', 
                  cursor: 'pointer',
                  '&:hover': { transform: 'scale(1.1)' } 
                }}
              >
                {initials}
              </Avatar>
            </Tooltip>
          </Box>
        </Box>

        <Container maxWidth="lg" sx={{ mt: 8 }}>
          <Grid container spacing={6} alignItems="center">
            {/* Left Content */}
            <Grid item xs={12} md={6}>
              <Box sx={{ animation: 'fadeIn 0.8s ease-out' }}>
                <Typography variant="h2" fontWeight="800" gutterBottom sx={{ lineHeight: 1.2 }}>
                  Premium video meetings. <br />
                  Now free for everyone.
                </Typography>
                <Typography variant="h6" color="text.secondary" sx={{ mb: 5, maxWidth: '500px' }}>
                  We re-engineered the service we built for secure business meetings, ZConnect, 
                  to make it free and available for all.
                </Typography>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 4 }}>
                  <Button 
                    variant="contained" 
                    size="large" 
                    startIcon={<VideoCallIcon />}
                    onClick={handleNewMeeting}
                    sx={{ px: 4, py: 1.5, fontSize: '1rem' }}
                  >
                    New Meeting
                  </Button>
                  
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TextField
                      placeholder="Enter a code or link"
                      variant="outlined"
                      size="small"
                      value={meetingCode}
                      onChange={(e) => setMeetingCode(e.target.value)}
                      sx={{ width: '250px' }}
                      InputProps={{
                        startAdornment: <KeyboardIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                      }}
                    />
                    <Button 
                      disabled={!meetingCode}
                      onClick={handleJoinVideoCall}
                      variant="contained"
                      sx={{ fontWeight: 'bold' }}
                    >
                      Join
                    </Button>
                  </Box>
                </Box>

                <Divider sx={{ mb: 4, opacity: 0.1 }} />
                
                <Box sx={{ display: 'flex', gap: 3 }}>
                  <Typography 
                    onClick={() => setOpenLearnMore(true)}
                    variant="body2" 
                    color="text.secondary" 
                    sx={{ display: 'flex', alignItems: 'center', gap: 0.5, cursor: 'pointer', '&:hover': { color: 'primary.main' } }}
                  >
                    <HelpOutline fontSize="small" /> Learn more
                  </Typography>
                  <Typography 
                    onClick={() => setOpenSettings(true)}
                    variant="body2" 
                    color="text.secondary" 
                    sx={{ display: 'flex', alignItems: 'center', gap: 0.5, cursor: 'pointer', '&:hover': { color: 'primary.main' } }}
                  >
                    <SettingsOutlined fontSize="small" /> Settings
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Right Content */}
            <Grid item xs={12} md={6}>
              <Paper 
                elevation={0}
                sx={{ 
                  p: 4, 
                  borderRadius: '24px', 
                  background: themeMode ? 'linear-gradient(135deg, #161b22 0%, #21262d 100%)' : 'linear-gradient(135deg, #ffffff 0%, #f0f2f5 100%)',
                  border: themeMode ? '1px solid #30363d' : '1px solid #e0e0e0',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <CalendarMonth sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                  <Typography variant="h5" fontWeight="bold">Schedule Your Success</Typography>
                  <Typography variant="body2" color="text.secondary">Plan your meetings ahead and stay synchronized.</Typography>
                </Box>
                
                <Box sx={{ mt: 4, p: 2, bgcolor: 'background.default', borderRadius: '12px', border: themeMode ? '1px solid #30363d' : '1px solid #e0e0e0' }}>
                  <Typography variant="caption" color="primary" fontWeight="bold">UPCOMING</Typography>
                  <Typography variant="body1" fontWeight="bold">Team Sync: Project Z</Typography>
                  <Typography variant="caption" color="text.secondary">Today at 4:30 PM • 35 mins</Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Container>

        {/* --- MODALS --- */}
        <Modal open={openProfile} onClose={() => setOpenProfile(false)}>
          <Box sx={{ ...modalStyle, zIndex: 10000 }}>
            <Avatar sx={{ width: 64, height: 64, bgcolor: 'primary.main', mb: 2, mx: 'auto', fontSize: '1.5rem' }}>
              {initials}
            </Avatar>
            <Typography variant="h6" fontWeight="bold" align="center">{name}</Typography>
            <Typography variant="body2" color="text.secondary" align="center" gutterBottom>
              Authenticated Account
            </Typography>
            <Divider sx={{ my: 2, opacity: 0.1 }} />
            <Box sx={{ textAlign: 'left', mb: 3 }}>
                <Typography variant="caption" color="primary" fontWeight="bold" display="block">FULL NAME</Typography>
                <Typography variant="body1" sx={{ mb: 1 }}>{name}</Typography>
                <Typography variant="caption" color="primary" fontWeight="bold" display="block">ACCOUNT STATUS</Typography>
                <Typography variant="body1">Active • Premium</Typography>
            </Box>
            <Button variant="contained" fullWidth color="error" onClick={handleLogout} sx={{ borderRadius: '10px' }}>
              Logout Session
            </Button>
          </Box>
        </Modal>

        <Modal open={openLearnMore} onClose={() => setOpenLearnMore(false)}>
          <Box sx={modalStyle}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>About ZConnect</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              ZConnect is an enterprise-grade video conferencing platform built for reliability and security. 
              Enjoy 4K video, crystal clear audio, and real-time collaboration.
            </Typography>
            <Button variant="outlined" fullWidth onClick={() => setOpenLearnMore(false)}>Close</Button>
          </Box>
        </Modal>

        <Modal open={openSettings} onClose={() => setOpenSettings(false)}>
          <Box sx={modalStyle}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>Settings</Typography>
            <List>
              <ListItem>
                <ListItemIcon><Palette /></ListItemIcon>
                <ListItemText 
                    primary="Theme" 
                    secondary={themeMode ? "Dark mode enabled" : "Light mode enabled (Preview)"} 
                />
                <Switch 
                    checked={themeMode} 
                    onChange={(e) => setThemeMode(e.target.checked)} 
                    color="primary"
                />
              </ListItem>
              <ListItem>
                <ListItemIcon><Notifications /></ListItemIcon>
                <ListItemText 
                    primary="Notifications" 
                    secondary={notifications ? "Meeting alerts ON" : "Meeting alerts OFF"} 
                />
                <Switch 
                    checked={notifications} 
                    onChange={(e) => setNotifications(e.target.checked)} 
                    color="primary"
                />
              </ListItem>
              <ListItem>
                <ListItemIcon><Security /></ListItemIcon>
                <ListItemText
                    primary="Media encryption"
                    secondary="Video & audio are always encrypted in transit (DTLS-SRTP)"
                />
                <Chip label="Always on" size="small" color="success" variant="outlined" />
              </ListItem>
            </List>
            <Button variant="contained" fullWidth onClick={() => setOpenSettings(false)}>Save Changes</Button>
          </Box>
        </Modal>
      </Box>

      <style>
        {`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        `}
      </style>
    </>
  );
}

export default withAuth(HomeComponent);
