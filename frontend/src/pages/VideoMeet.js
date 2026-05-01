import React, { useEffect, useRef, useState, useCallback } from "react";
import io from "socket.io-client";
import { 
  Badge, 
  IconButton, 
  TextField, 
  Button, 
  Tooltip, 
  Typography, 
  Box, 
  Drawer,
  Tabs,
  Tab,
  Paper,
  Divider,
  Avatar,
  Chip,
  useTheme
} from "@mui/material";
import { 
  Videocam as VideocamIcon, 
  VideocamOff as VideocamOffIcon,
  Mic as MicIcon,
  MicOff as MicOffIcon,
  CallEnd as CallEndIcon,
  ScreenShare as ScreenShareIcon,
  StopScreenShare as StopScreenShareIcon,
  Chat as ChatIcon,
  People as PeopleIcon,
  ContentCopy as CopyIcon,
  InfoOutlined as InfoIcon,
  SettingsOutlined as SettingsIcon,
  Send as SendIcon,
  MoreVert as MoreIcon,
  Mood as MoodIcon,
  PersonOutline
} from "@mui/icons-material";
import server from "../environment";
import "../styles/VideoMeet.css";

const server_url = server;
const peerConfigConnections = {
  iceServers: [{ urls: "stun:stun.l.google.com:10302" }],
};

/**
 * Core Video Meeting Client Interface.
 * Controls the Lobby stage, handles WebRTC data/video channel multiplexing, 
 * Socket.IO signaling event parsing, and layout UI for local vs remote video participants.
 * 
 * @returns {JSX.Element} The comprehensive video call and lobby layouts.
 */
export default function VideoMeetComponent() {
  // Refs
  const socketRef = useRef();
  const socketIdRef = useRef();
  const localVideoref = useRef();
  const connectionsRef = useRef({});
  const videoRef = useRef([]);

  // Meeting State
  const [inMeeting, setInMeeting] = useState(false);
  const [username, setUsername] = useState(localStorage.getItem("userData") ? JSON.parse(localStorage.getItem("userData")).name : "");
  const [isLobby, setIsLobby] = useState(true);

  // Media State
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [screenAvailable, setScreenAvailable] = useState(false);
  const [localStream, setLocalStream] = useState(null);

  // Participants & UI State
  const [videos, setVideos] = useState([]);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [newMessagesCount, setNewMessagesCount] = useState(0);
  const [openDrawer, setOpenDrawer] = useState(false);
  const [activeTab, setActiveTab] = useState(0); // 0 for Chat, 1 for Participants

  // Room Info
  const roomId = window.location.pathname.split("/")[1];
  const theme = useTheme();

  // Initialize Media on Load
  useEffect(() => {
    const initializeMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: true, 
          audio: true 
        });
        setLocalStream(stream);
        setScreenAvailable(!!navigator.mediaDevices.getDisplayMedia);
      } catch (err) {
        console.error("Error accessing media devices:", err);
      }
    };
    initializeMedia();

    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  // ✅ Auto-attach stream to video element when it mounts/updates
  useEffect(() => {
    if (localStream && localVideoref.current) {
        localVideoref.current.srcObject = localStream;
    }
  }, [localStream, isLobby]);

  /**
   * Initializes and manages WebRTC logic.
   * Configures Socket signals such as new connections ("user-joined"), ICE candidate swaps ("signal"),
   * Session Offer/Answers via local/remote Descriptions, user exits ("user-left"), and interactive room messages ("chat-message").
   */
  const connectToSocketServer = useCallback(() => {
    socketRef.current = io.connect(server_url, { secure: false });

    socketRef.current.on("signal", (fromId, message) => {
      const signal = JSON.parse(message);
      if (fromId === socketIdRef.current) return;

      const pc = connectionsRef.current[fromId];
      if (signal.sdp) {
        pc.setRemoteDescription(new RTCSessionDescription(signal.sdp))
          .then(() => {
            if (signal.sdp.type === "offer") {
              pc.createAnswer().then(description => {
                pc.setLocalDescription(description).then(() => {
                  socketRef.current.emit("signal", fromId, JSON.stringify({ sdp: pc.localDescription }));
                });
              });
            }
          });
      }
      if (signal.ice) {
        pc.addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.error(e));
      }
    });

    socketRef.current.on("connect", () => {
      socketIdRef.current = socketRef.current.id;
      socketRef.current.emit("join-call", window.location.href);

      socketRef.current.on("chat-message", (data, sender, senderId) => {
        setMessages(prev => [...prev, { sender, data, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
        if (senderId !== socketIdRef.current) {
          setNewMessagesCount(prev => prev + 1);
        }
      });

      socketRef.current.on("user-left", (id) => {
        setVideos(prev => prev.filter(v => v.socketId !== id));
        if (connectionsRef.current[id]) {
          connectionsRef.current[id].close();
          delete connectionsRef.current[id];
        }
      });

      socketRef.current.on("user-joined", (id, clients) => {
        clients.forEach(socketListId => {
          if (socketListId === socketIdRef.current) return;
          if (connectionsRef.current[socketListId]) return;

          const pc = new RTCPeerConnection(peerConfigConnections);
          connectionsRef.current[socketListId] = pc;

          pc.onicecandidate = (event) => {
            if (event.candidate) {
              socketRef.current.emit("signal", socketListId, JSON.stringify({ ice: event.candidate }));
            }
          };

          pc.onaddstream = (event) => {
            setVideos(prev => {
              const existing = prev.find(v => v.socketId === socketListId);
              if (existing) {
                return prev.map(v => v.socketId === socketListId ? { ...v, stream: event.stream } : v);
              }
              return [...prev, { socketId: socketListId, stream: event.stream }];
            });
          };

          if (localStream) {
            pc.addStream(localStream);
          }

          if (id === socketIdRef.current) {
            pc.createOffer().then(description => {
              pc.setLocalDescription(description).then(() => {
                socketRef.current.emit("signal", socketListId, JSON.stringify({ sdp: pc.localDescription }));
              });
            });
          }
        });
      });
    });
  }, [localStream]);

  /**
   * Prepares the user moving from the Lobby screen into the actual Meeting connection topology.
   * Prevents missing username validation before instantiating active socket channels.
   */
  const handleJoin = () => {
    if (!username.trim()) return alert("Please enter your name");
    setIsLobby(false);
    setInMeeting(true);
    connectToSocketServer();
  };

  /**
   * Toggles the local participant's stream video track output on/off.
   */
  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => (track.enabled = !videoEnabled));
      setVideoEnabled(!videoEnabled);
    }
  };

  /**
   * Toggles the local participant's stream audio track output on/off.
   */
  const toggleAudio = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => (track.enabled = !audioEnabled));
      setAudioEnabled(!audioEnabled);
    }
  };

  /**
   * Requests Display Media permission from the browser.
   * Swaps the ongoing video streams tied to PeerConnections and points them to display output (Screen Share).
   */
  const handleScreenShare = async () => {
    try {
      if (!screenSharing) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        setScreenSharing(true);
        
        // Replace track in all connections
        const videoTrack = screenStream.getVideoTracks()[0];
        videoTrack.onended = () => stopScreenShare();
        
        if (localVideoref.current) localVideoref.current.srcObject = screenStream;

        for (let id in connectionsRef.current) {
          const senders = connectionsRef.current[id].getSenders();
          const sender = senders.find(s => s.track.kind === "video");
          if (sender) sender.replaceTrack(videoTrack);
        }
      } else {
        stopScreenShare();
      }
    } catch (e) {
      console.error(e);
    }
  };

  /**
   * Destroys existing Screen Share capability, reverting the active outgoing video track
   * explicitly back to the original local video camera track output across all remote connections.
   */
  const stopScreenShare = () => {
    setScreenSharing(false);
    if (localVideoref.current) localVideoref.current.srcObject = localStream;
    const videoTrack = localStream.getVideoTracks()[0];
    for (let id in connectionsRef.current) {
      const senders = connectionsRef.current[id].getSenders();
      const sender = senders.find(s => s.track.kind === "video");
      if (sender) sender.replaceTrack(videoTrack);
    }
  };

  /**
   * Verifies and pushes a typed out text message globally inside the Socket IO Room logic.
   * Updates state appropriately by dispatching native message signals.
   */
  const sendMessage = () => {
    if (!message.trim()) return;
    socketRef.current.emit("chat-message", message, username);
    setMessage("");
  };

  /**
   * Safely exits and disconnects the user from the ongoing video session.
   */
  const handleEndCall = () => {
    window.location.href = "/";
  };

  /**
   * Copies the specific Meeting Room join-code link URL to the System's clipboard.
   */
  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    alert("Room ID copied to clipboard!");
  };

  if (isLobby) {
    return (
      <Box className="lobby-container" sx={{ bgcolor: 'background.default' }}>
        <Box className="lobby-card glass-morphism" sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
          <div className="lobby-preview">
            <video ref={localVideoref} autoPlay muted playsInline></video>
            <div className="lobby-controls-preview">
              <IconButton onClick={toggleVideo} className={`icon-btn ${!videoEnabled ? 'danger' : 'active-primary'}`}>
                {videoEnabled ? <VideocamIcon /> : <VideocamOffIcon />}
              </IconButton>
              <IconButton onClick={toggleAudio} className={`icon-btn ${!audioEnabled ? 'danger' : 'active-primary'}`}>
                {audioEnabled ? <MicIcon /> : <MicOffIcon />}
              </IconButton>
            </div>
            {!videoEnabled && (
              <div className="video-off-overlay">
                <Avatar sx={{ width: 120, height: 120, bgcolor: 'primary.main', fontSize: '3rem' }}>
                  {username ? username.charAt(0).toUpperCase() : <PersonOutline />}
                </Avatar>
              </div>
            )}
          </div>
          <div className="lobby-details">
            <Typography variant="h4" fontWeight="800" color="text.primary">Ready to join?</Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', mb: 2 }}>Meeting Room: <b style={{ color: theme.palette.text.primary }}>{roomId}</b></Typography>
            <TextField
              label="What's your name?"
              variant="outlined"
              fullWidth
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              sx={{ 
                mt: 1,
                mb: 3
              }}
            />
            <Button 
              variant="contained" 
              size="large" 
              fullWidth 
              onClick={handleJoin}
              style={{ padding: '15px', fontWeight: 'bold' }}
            >
              Join Meeting
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }} textAlign="center">
              Your video and audio are {videoEnabled ? 'ON' : 'OFF'} by default.
            </Typography>
          </div>
        </Box>
      </Box>
    );
  }

  return (
    <Box className="meeting-container" sx={{ bgcolor: 'background.default', color: 'text.primary' }}>
      {/* Top Header Placeholder / Info */}
      <Box sx={{ position: 'absolute', top: 20, left: 20, zIndex: 10, display: 'flex', gap: 2 }}>
        <Chip 
          icon={<InfoIcon style={{ color: 'white' }} />} 
          label={`Room: ${roomId}`} 
          onClick={copyRoomId}
          sx={{ background: 'rgba(0,0,0,0.5)', color: 'white', backdropFilter: 'blur(10px)', '&:hover': { background: 'rgba(0,0,0,0.7)' } }}
        />
      </Box>

      <div className="main-meeting">
        <div className="video-grid" style={{ 
          gridTemplateColumns: videos.length === 0 ? '1fr' : 
                               videos.length === 1 ? '1fr 1fr' : 
                               videos.length <= 3 ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)' 
        }}>
          {/* Local Participant */}
          <Box className="video-wrapper active-speaker" sx={{ bgcolor: 'background.paper', borderColor: 'divider' }}>
             <video ref={localVideoref} autoPlay muted playsInline></video>
             <div className="participant-name">{username} (You)</div>
             {!videoEnabled && (
                <Avatar sx={{ width: 80, height: 80, bgcolor: 'primary.main', position: 'absolute' }}>
                  {username.charAt(0).toUpperCase()}
                </Avatar>
             )}
          </Box>

          {/* Remote Participants */}
          {videos.map((v) => (
            <Box key={v.socketId} className="video-wrapper" sx={{ bgcolor: 'background.paper', borderColor: 'divider' }}>
              <video
                autoPlay
                playsInline
                ref={(el) => {
                  if (el && v.stream) el.srcObject = v.stream;
                }}
              ></video>
              <div className="participant-name">Participant</div>
            </Box>
          ))}
        </div>

        {/* Side Drawer */}
        <Drawer
          anchor="right"
          open={openDrawer}
          onClose={() => setOpenDrawer(false)}
          PaperProps={{
            sx: { width: 350, bgcolor: 'background.paper', color: 'text.primary', borderLeft: '1px solid', borderColor: 'divider' }
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', h: '100%' }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)} variant="fullWidth">
                <Tab icon={<ChatIcon />} label="Chat" sx={{ color: 'text.primary' }} />
                <Tab icon={<PeopleIcon />} label={`People (${videos.length + 1})`} sx={{ color: 'text.primary' }} />
              </Tabs>
            </Box>

            {activeTab === 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
                <div className="chat-messages">
                  {messages.length > 0 ? messages.map((m, i) => (
                    <div key={i} className="message-item">
                      <div className="message-header">
                        <span style={{ fontWeight: 600, color: '#f0f6fc' }}>{m.sender}</span>
                        <span>{m.time}</span>
                      </div>
                      <div className="message-content">{m.data}</div>
                    </div>
                  )) : (
                    <Box textAlign="center" mt={4} color="text.secondary">
                      <ChatIcon sx={{ fontSize: 48, opacity: 0.2, mb: 1 }} />
                      <Typography variant="body2">No messages yet. <br /> Start the conversation!</Typography>
                    </Box>
                  )}
                </div>
                <div className="chat-input-area">
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Type a message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                    sx={{ bgcolor: 'background.default', borderRadius: '8px' }}
                  />
                  <IconButton onClick={sendMessage} color="primary">
                    <SendIcon />
                  </IconButton>
                </div>
              </Box>
            ) : (
              <Box p={2}>
                <Typography variant="subtitle2" color="text.secondary" mb={2}>IN MEETING</Typography>
                <Box display="flex" alignItems="center" gap={2} mb={2}>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>{username.charAt(0).toUpperCase()}</Avatar>
                  <Typography variant="body1">{username} (You)</Typography>
                </Box>
                {videos.map(v => (
                   <Box key={v.socketId} display="flex" alignItems="center" gap={2} mb={2}>
                    <Avatar sx={{ bgcolor: '#30363d' }}><PeopleIcon /></Avatar>
                    <Typography variant="body1">Guest Participant</Typography>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </Drawer>
      </div>

      {/* Modern Control Bar */}
      <Box component="footer" className="control-bar glass-morphism" sx={{ bgcolor: 'background.paper', borderTop: '1px solid', borderColor: 'divider' }}>
        <div className="control-group">
          <IconButton onClick={() => setOpenDrawer(!openDrawer)} className="icon-btn">
            <InfoIcon />
            <span>Info</span>
          </IconButton>
        </div>

        <div className="control-group">
          <IconButton onClick={toggleAudio} className={`icon-btn ${!audioEnabled ? 'danger' : ''}`}>
            {audioEnabled ? <MicIcon /> : <MicOffIcon />}
            <span>{audioEnabled ? 'Mute' : 'Unmute'}</span>
          </IconButton>
          <IconButton onClick={toggleVideo} className={`icon-btn ${!videoEnabled ? 'danger' : ''}`}>
            {videoEnabled ? <VideocamIcon /> : <VideocamOffIcon />}
            <span>{videoEnabled ? 'Stop Video' : 'Start Video'}</span>
          </IconButton>
          
          {screenAvailable && (
            <IconButton onClick={handleScreenShare} className={`icon-btn ${screenSharing ? 'active-primary' : ''}`}>
              {screenSharing ? <StopScreenShareIcon /> : <ScreenShareIcon />}
              <span>{screenSharing ? 'Stop Share' : 'Share Screen'}</span>
            </IconButton>
          )}

          <IconButton className="icon-btn">
            <MoodIcon />
            <span>React</span>
          </IconButton>

          <Button 
            variant="contained" 
            color="error" 
            startIcon={<CallEndIcon />}
            onClick={handleEndCall}
            sx={{ borderRadius: '8px', px: 3, ml: 2, fontWeight: 'bold' }}
          >
            End Call
          </Button>
        </div>

        <div className="control-group">
          <Badge badgeContent={newMessagesCount} color="error">
            <IconButton onClick={() => { setOpenDrawer(true); setActiveTab(0); setNewMessagesCount(0); }} className="icon-btn">
              <ChatIcon />
              <span>Chat</span>
            </IconButton>
          </Badge>
          <IconButton onClick={() => { setOpenDrawer(true); setActiveTab(1); }} className="icon-btn">
            <PeopleIcon />
            <span>People</span>
          </IconButton>
        </div>
      </Box>
    </Box>
  );
}
