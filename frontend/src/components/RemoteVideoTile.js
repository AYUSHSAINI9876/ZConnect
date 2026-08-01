import React, { useEffect, useRef } from "react";
import { Box } from "@mui/material";

/**
 * Renders a single remote participant's video stream. Memoized so that a chat
 * message or unrelated state update elsewhere in VideoMeet doesn't re-render
 * every tile in the grid — only the tiles whose stream/label actually changed.
 */
const RemoteVideoTile = React.memo(function RemoteVideoTile({ stream, label }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <Box className="video-wrapper" sx={{ bgcolor: "background.paper", borderColor: "divider" }}>
      <video ref={videoRef} autoPlay playsInline />
      <div className="participant-name">{label}</div>
    </Box>
  );
});

export default RemoteVideoTile;
