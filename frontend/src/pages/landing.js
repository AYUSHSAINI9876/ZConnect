import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import { 
  Avatar, 
  Box, 
  Button, 
  Modal, 
  Typography, 
  IconButton,
  Tooltip,
  Divider,
  useTheme
} from "@mui/material";
import { Close, AccountCircle, Badge, AlternateEmail } from "@mui/icons-material";
import "../styles/landing.css";

const modalStyle = (theme) => ({
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 350,
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: 24,
  p: 4,
  borderRadius: '20px',
  color: 'text.primary',
  textAlign: 'center'
});

/**
 * The marketing and initial public landing view of ZConnect.
 * Exposes core features, about section, and navigational routing for both unauthenticated and authenticated traffic.
 * 
 * @returns {JSX.Element} Landing UI containing marketing payload and dynamic top navigation.
 */
export default function LandingPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { userData, handleLogout } = useContext(AuthContext);
  const [openProfile, setOpenProfile] = useState(false);

  /**
   * Smoothly scrolls the window to a specified DOM node ID on the page.
   * 
   * @param {string} id - HTML logical ID of the section to route visual focus to.
   */
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const name = userData?.name || "User";
  const initials = name.charAt(0).toUpperCase();

  return (
    <Box className="landing-page" sx={{ bgcolor: 'background.default', color: 'text.primary' }}>
      <Box component="nav" className="landing-nav glass-morphism" sx={{ background: theme.palette.mode === 'dark' ? 'rgba(13, 17, 23, 0.7)' : 'rgba(255, 255, 255, 0.7)' }}>
        <div className="logo-text" onClick={() => navigate("/")}>
          ZConnect
        </div>
        <div className="nav-links">
          <div className="nav-link" onClick={() => scrollToSection("features")}>Features</div>
          <div className="nav-link" onClick={() => scrollToSection("about")}>About</div>
          
          {userData ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Button 
                variant="outlined" 
                onClick={() => navigate("/home")}
                sx={{ borderRadius: '20px', textTransform: 'none', color: 'text.primary', borderColor: 'divider' }}
              >
                Go to Dashboard
              </Button>
              <Tooltip title="View Profile">
                <Avatar 
                  onClick={() => setOpenProfile(true)}
                  sx={{ 
                    bgcolor: 'var(--primary)', 
                    cursor: 'pointer',
                    transition: 'transform 0.2s',
                    '&:hover': { transform: 'scale(1.1)' }
                  }}
                >
                  {initials}
                </Avatar>
              </Tooltip>
            </Box>
          ) : (
            <button className="nav-btn" onClick={() => navigate("/auth")}>Get Started</button>
          )}
        </div>
      </Box>

      {/* Profile Modal */}
      <Modal open={openProfile} onClose={() => setOpenProfile(false)}>
        <Box sx={modalStyle(theme)}>
          <IconButton 
            onClick={() => setOpenProfile(false)} 
            sx={{ position: 'absolute', right: 8, top: 8, color: 'grey.500' }}
          >
            <Close />
          </IconButton>
          
          <Avatar sx={{ width: 80, height: 80, bgcolor: 'var(--primary)', fontSize: '2rem', margin: '0 auto 20px' }}>
            {initials}
          </Avatar>
          
          <Typography variant="h5" fontWeight="bold" gutterBottom>{name}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>User Profile Details</Typography>
          
          <Divider sx={{ mb: 3 }} />
          
          <Box sx={{ textAlign: 'left', mb: 4 }}>
             <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <AccountCircle sx={{ color: 'var(--primary)' }} />
                <Box>
                    <Typography variant="caption" color="grey.500">Full Name</Typography>
                    <Typography variant="body1">{name}</Typography>
                </Box>
             </Box>
             <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Badge sx={{ color: 'var(--primary)' }} />
                <Box>
                    <Typography variant="caption" color="grey.500">Status</Typography>
                    <Typography variant="body1">Premium User</Typography>
                </Box>
             </Box>
          </Box>

          <Button 
            variant="contained" 
            fullWidth 
            color="error" 
            onClick={() => {
                handleLogout();
                setOpenProfile(false);
            }}
            sx={{ borderRadius: '10px', textTransform: 'none' }}
          >
            Logout session
          </Button>
        </Box>
      </Modal>

      <main className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">
            Seamless <br />
            <span style={{ color: "var(--primary)" }}>Conferencing</span> <br />
            for the Digital Era.
          </h1>
          <p className="hero-subtitle">
            Experience crystalline video, spatial audio, and low-latency collaboration 
            that feels as natural as being in the same room. Modern problems require 
            premium solutions.
          </p>
          <div className="hero-cta">
            <button className="nav-btn" style={{ padding: "1rem 2rem", fontSize: "1.1rem" }} onClick={() => navigate("/auth")}>
              {userData ? "Joined as " + name : "Sign Up for Free"}
            </button>
            {!userData && (
                <button className="nav-btn" style={{ background: "transparent", border: "2px solid var(--border)", color: "var(--text-main)" }} onClick={() => navigate("/auth")}>
                Login Now
                </button>
            )}
          </div>
        </div>
        <div className="hero-visual">
          <div className="visual-image-container glass-morphism" style={{ borderRadius: '24px', overflow: 'hidden', padding: '10px', boxShadow: '0 0 40px rgba(11, 92, 255, 0.3)' }}>
             <img
              src="/meeting_preview.png"
              alt="Video Conferencing Preview"
              className="visual-image"
              style={{ objectFit: 'cover', height: '100%', width: '100%', borderRadius: '14px' }}
            />
          </div>
        </div>
      </main>

      <Box component="section" id="features" sx={{ padding: '100px 8%', bgcolor: 'background.paper' }}>
        <Typography variant="h3" sx={{ textAlign: 'center', marginBottom: '60px', fontWeight: '800' }}>Why Choose ZConnect?</Typography>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px' }}>
          <Box className="premium-card" sx={{ padding: '40px', bgcolor: 'background.default' }}>
             <div style={{ width: '50px', height: '50px', background: 'rgba(11, 92, 255, 0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                <span style={{ fontSize: '1.5rem' }}>🎬</span>
             </div>
            <Typography variant="h6" sx={{ marginBottom: '15px', color: 'primary.main', fontWeight: 'bold' }}>Ultra HD Video</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: '1.6' }}>Crystal clear 4K video resolution with adaptive bitrate for any connection speed. Stay connected without compromise.</Typography>
          </Box>
          <Box className="premium-card" sx={{ padding: '40px', bgcolor: 'background.default' }}>
            <div style={{ width: '50px', height: '50px', background: 'rgba(11, 92, 255, 0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                <span style={{ fontSize: '1.5rem' }}>🔒</span>
             </div>
            <Typography variant="h6" sx={{ marginBottom: '15px', color: 'primary.main', fontWeight: 'bold' }}>Secure by Design</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: '1.6' }}>End-to-end encryption for all your conversations, ensuring maximum privacy and security for your business or personal calls.</Typography>
          </Box>
          <Box className="premium-card" sx={{ padding: '40px', bgcolor: 'background.default' }}>
            <div style={{ width: '50px', height: '50px', background: 'rgba(11, 92, 255, 0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                <span style={{ fontSize: '1.5rem' }}>🤝</span>
             </div>
            <Typography variant="h6" sx={{ marginBottom: '15px', color: 'primary.main', fontWeight: 'bold' }}>Smart Collaboration</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: '1.6' }}>Integrated whiteboards, lightning-fast screen sharing, and real-time chat designed for seamless teamwork and brainstorming.</Typography>
          </Box>
        </div>
      </Box>

      <Box component="section" id="about" sx={{ padding: '100px 8%', bgcolor: 'background.default' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <Typography variant="h3" sx={{ marginBottom: '30px', fontWeight: '800' }}>Redefining Connectivity</Typography>
          <Typography variant="h6" color="text.secondary" sx={{ lineHeight: '1.8', marginBottom: '40px' }}>
            ZConnect started with a simple vision: to bridge the gap between digital and physical presence. 
            Built on state-of-the-art WebRTC technology and hosted on ultra-low latency edge servers, 
            we provide a communication infrastructure that global teams depend on every day. 
            Whether it's a 1-on-1 catchup or a town hall with hundreds, ZConnect delivers brilliance.
          </Typography>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '40px' }}>
            <div>
              <Typography variant="h4" color="primary.main">99.9%</Typography>
              <Typography color="text.secondary">Uptime</Typography>
            </div>
            <div>
              <Typography variant="h4" color="primary.main">40ms</Typography>
              <Typography color="text.secondary">Latency</Typography>
            </div>
            <div>
              <Typography variant="h4" color="primary.main">2M+</Typography>
              <Typography color="text.secondary">Daily Users</Typography>
            </div>
          </div>
        </div>
      </Box>

      <Box component="footer" sx={{ padding: '60px 8%', borderTop: '1px solid', borderColor: 'divider', textAlign: 'center', color: 'text.secondary', bgcolor: 'background.default' }}>
        <Typography sx={{ marginBottom: '10px' }}>&copy; 2026 ZConnect. Engineered for Excellence.</Typography>
        <Typography variant="caption" sx={{ opacity: 0.6 }}>
          Privacy Policy • Terms of Service • Contact Support
        </Typography>
      </Box>
    </Box>
  );
}
