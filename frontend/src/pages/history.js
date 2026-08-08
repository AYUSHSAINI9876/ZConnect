import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  IconButton,
  Container,
  Grid,
  Paper,
  Button,
  Skeleton
} from "@mui/material";
import {
  CalendarToday,
  AccessTime,
  MeetingRoom,
  ArrowBack
} from "@mui/icons-material";
import BrandLogo from "../components/BrandLogo";
/**
 * Component for displaying the User's Video Meeting History.
 * Retrieves historical session data on component mount and presents it in a responsive card grid format.
 * Employs icons and actionable buttons for re-joining meetings.
 * 
 * @returns {JSX.Element} A page component holding the history of joined/created meetings.
 */
export default function History() {
  const { getHistoryOfUser } = useContext(AuthContext);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const history = await getHistoryOfUser();
        setMeetings(history);
      } catch (err) {
        console.error("Failed to fetch history:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Local utility to pretty-print given ISO date strings.
   * 
   * @param {string} dateString - The raw unformatted date.
   * @returns {string} User-friendly locale date string.
   */
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  /**
   * Local utility to prettify extraction of time in 12-hr AM/PM format from an ISO date string.
   * 
   * @param {string} dateString - The raw unformatted date representing the time.
   * @returns {string} The localized time standard representation for the UI.
   */
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <>
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', color: 'text.primary', py: 6 }}>
        <Container maxWidth="md">
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 4, gap: 2 }}>
            <IconButton onClick={() => navigate("/home")} color="primary" sx={{ border: '1px solid', borderColor: 'divider' }}>
              <ArrowBack />
            </IconButton>
            <BrandLogo size={30} showText={false} />
            <Typography variant="h4" fontWeight="800">Meeting History</Typography>
          </Box>

          {loading ? (
            <Grid container spacing={3}>
              {[0, 1, 2].map((i) => (
                <Grid item xs={12} key={i}>
                  <Skeleton variant="rounded" height={104} sx={{ borderRadius: '16px' }} />
                </Grid>
              ))}
            </Grid>
          ) : meetings.length !== 0 ? (
            <Grid container spacing={3}>
              {meetings.map((e, i) => (
                <Grid item xs={12} key={i}>
                  <Paper 
                    elevation={0}
                    sx={{ 
                      p: 3, 
                      borderRadius: '16px', 
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'divider',
                      transition: 'all 0.3s',
                      '&:hover': { borderColor: 'primary.main' }
                    }}
                  >
                    <Grid container alignItems="center" spacing={2}>
                      <Grid item xs={12} sm={4}>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Box sx={{ p: 1, bgcolor: 'rgba(11, 92, 255, 0.1)', borderRadius: '10px' }}>
                            <MeetingRoom color="primary" />
                          </Box>
                          <Box>
                            <Typography variant="caption" color="text.secondary">MEETING CODE</Typography>
                            <Typography variant="body1" fontWeight="bold">{e.meetingCode}</Typography>
                          </Box>
                        </Box>
                      </Grid>
                      
                      <Grid item xs={12} sm={4}>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Box sx={{ p: 1, bgcolor: 'rgba(255, 255, 255, 0.05)', borderRadius: '10px' }}>
                            <CalendarToday sx={{ color: 'text.secondary' }} />
                          </Box>
                          <Box>
                            <Typography variant="caption" color="text.secondary">DATE</Typography>
                            <Typography variant="body1">{formatDate(e.date)}</Typography>
                          </Box>
                        </Box>
                      </Grid>

                      <Grid item xs={12} sm={4}>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Box sx={{ p: 1, bgcolor: 'rgba(255, 255, 255, 0.05)', borderRadius: '10px' }}>
                            <AccessTime sx={{ color: 'text.secondary' }} />
                          </Box>
                          <Box>
                            <Typography variant="caption" color="text.secondary">TIME</Typography>
                            <Typography variant="body1">{formatTime(e.date)}</Typography>
                          </Box>
                        </Box>
                      </Grid>
                    </Grid>
                    
                    <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                      <Button 
                        size="small" 
                        variant="outlined" 
                        onClick={() => navigate(`/${e.meetingCode}`)}
                        sx={{ borderRadius: '8px' }}
                      >
                        Re-join Meeting
                      </Button>
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Box sx={{ textAlign: 'center', py: 10 }}>
              <Typography variant="h6" color="text.secondary">No meetings found in your history.</Typography>
              <Button 
                variant="contained" 
                sx={{ mt: 3 }} 
                onClick={() => navigate("/home")}
              >
                Back to Home
              </Button>
            </Box>
          )}
        </Container>
      </Box>
    </>
  );
}
