// Free, publicly-documented demo TURN relay (OpenRelay project) used as a working
// out-of-the-box fallback so calls still connect for users behind restrictive
// NATs/firewalls where plain STUN isn't enough. It's rate-limited — for production
// traffic, set REACT_APP_TURN_URLS/_USERNAME/_CREDENTIAL to your own TURN provider.
const DEFAULT_TURN_URLS = [
  "turn:openrelay.metered.ca:80",
  "turn:openrelay.metered.ca:443",
  "turn:openrelay.metered.ca:443?transport=tcp",
];
const DEFAULT_TURN_USERNAME = "openrelayproject";
const DEFAULT_TURN_CREDENTIAL = "openrelayproject";

/**
 * Builds the RTCPeerConnection ICE server list: Google's public STUN server
 * (correct port — the previous config had a typo, :10302 instead of :19302,
 * which silently broke NAT discovery) plus a TURN relay fallback.
 */
export const getIceServers = () => {
  const turnUrls = (process.env.REACT_APP_TURN_URLS || DEFAULT_TURN_URLS.join(","))
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  return [
    { urls: "stun:stun.l.google.com:19302" },
    {
      urls: turnUrls,
      username: process.env.REACT_APP_TURN_USERNAME || DEFAULT_TURN_USERNAME,
      credential: process.env.REACT_APP_TURN_CREDENTIAL || DEFAULT_TURN_CREDENTIAL,
    },
  ];
};
