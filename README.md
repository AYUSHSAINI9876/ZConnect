<div align="center">

# 🚀 ZConnect

### Seamless Conferencing for the Digital Era

A production-deployed, full-stack video conferencing platform — peer-to-peer **WebRTC** video, **Socket.IO** signalling, real-time chat, screen sharing, and JWT-secured accounts.

<br/>

### 🌐 [**Launch the Live App →**](https://z-connect-beige.vercel.app)

[![Live App](https://img.shields.io/badge/Live_App-Vercel-000000?style=for-the-badge&logo=vercel)](https://z-connect-beige.vercel.app)
[![API](https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://zconnect-backend-nje4.onrender.com/health)
[![Database](https://img.shields.io/badge/Database-MongoDB_Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)

![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.IO-010101?style=flat-square&logo=socket.io&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-333333?style=flat-square&logo=webrtc&logoColor=white)
![MUI](https://img.shields.io/badge/MUI_5-007FFF?style=flat-square&logo=mui&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)

</div>

---

## 🔗 Live Deployment

| Service | Platform | URL |
| :--- | :--- | :--- |
| **Web App** | Vercel | **https://z-connect-beige.vercel.app** |
| **REST API + Signalling** | Render | https://zconnect-backend-nje4.onrender.com |
| **Health / build check** | Render | [`/health`](https://zconnect-backend-nje4.onrender.com/health) |
| **Database** | MongoDB Atlas | `ZConnect` cluster (M0, Mumbai `ap-south-1`) |

> [!NOTE]
> The API runs on Render's free tier, which sleeps after ~15 minutes of inactivity. **The first request may take up to 50 seconds** while the instance wakes. Subsequent requests are immediate. This is a hosting-plan characteristic, not an application defect.

**Verify what's running at any time:**

```bash
curl https://zconnect-backend-nje4.onrender.com/health
# {"status":"ok","commit":"2ca0840","mockMode":false,"uptimeSeconds":32}
```

`commit` is the exact deployed Git SHA · `mockMode:false` confirms a live database connection.

---

## 📸 Screenshots

### Landing Page
*Hero section with live-preview mockup, sticky glass navigation, and smooth scroll anchors.*
![Landing Page](./screenshots/landing.png)

### Features & About
*Responsive auto-fit card grid with hover elevation, plus platform statistics.*
![Features](./screenshots/landing-features.png)

### Authentication
*Unified Login / Register panel — inline validation, password visibility toggle, loading states, and server-side error surfacing.*
![Authentication](./screenshots/auth.png)

### Dashboard
*Create an instant meeting with a cryptographically random code, or join by code. Includes profile, settings, and history access.*
![Dashboard](./screenshots/dashboard.png)

---

## ✨ Features

### 🎥 Meetings
- **Peer-to-peer WebRTC video & audio** using the modern `addTrack` / `ontrack` API
- **Pre-join lobby** — preview your camera and toggle mic/video *before* entering
- **Screen sharing** via seamless `replaceTrack` (no renegotiation flicker)
- **Live chat** with unread-message badges
- **Participants panel** with live count
- **One-click invite** — copies the full joinable URL
- **Shareable meeting codes** — readable `abc-defg-hij` format, no ambiguous characters (`0`/`O`, `1`/`l`)

### 🔐 Accounts
- **Real JWT authentication** — signed, expiring tokens verified server-side
- **bcrypt password hashing** (cost factor 10) on every path
- **Protected routes** — client guard *and* server middleware
- **Automatic session expiry** — the client proactively logs out on expired tokens; any `401` triggers a clean logout
- **Persistent meeting history** stored per user

### 🎨 Interface
- **Light & dark themes**, persisted to `localStorage`
- **Non-blocking toast notifications** (no native `alert()` anywhere)
- **Error boundary** — a broken subtree shows a recovery screen instead of a white page
- **Loading skeletons** rather than layout-shifting spinners
- **Responsive** from mobile through desktop

---

## 🏗️ Architecture

```
┌────────────────────────────┐         ┌──────────────────────────────┐
│   Vercel (Static CDN)      │         │   Render (Persistent Node)   │
│                            │  HTTPS  │                              │
│   React 18 SPA             │◄───────►│   Express REST API           │
│   • Code-split routes      │   WSS   │   • JWT auth middleware      │
│   • MUI 5 theming          │◄───────►│   • Rate limiting            │
│   • Context state          │         │   • Socket.IO signalling     │
└────────────────────────────┘         └──────────────┬───────────────┘
             │                                        │
             │      ⚡ WebRTC — media flows            │ Mongoose
             │      directly peer-to-peer,             ▼
             │      never through the server  ┌──────────────────────┐
             ▼                                │   MongoDB Atlas      │
      ┌─────────────┐                         │   Users · Meetings   │
      │ Other Peers │                         └──────────────────────┘
      └─────────────┘
```

### Why two platforms?

**Vercel cannot host this backend.** Vercel's Node runtime is *stateless serverless functions* — no long-lived WebSocket server, no shared in-memory state between invocations. Socket.IO requires exactly that: a persistent process holding open connections plus per-room state for call signalling.

Deploying the API to Vercel would leave login working while **every video call silently failed**. Render runs it as a normal long-lived process, which is what Socket.IO needs.

### How a call actually connects

1. Both peers open the meeting URL and connect to Socket.IO
2. The server announces `user-joined` and shares the room's socket IDs
3. Peers exchange SDP offers/answers and ICE candidates **through the server**
4. Once negotiated, **audio/video flows directly between browsers** — the server never sees media
5. STUN discovers public addresses; **TURN relays** when symmetric NAT or a strict firewall blocks a direct path

> [!IMPORTANT]
> This is a **mesh** topology — every participant connects to every other. Ideal for **1-on-1 and small groups (≈2–6 people)**. Beyond that, upstream bandwidth becomes the bottleneck and an SFU (LiveKit, mediasoup, Janus) would be required.

---

## 🛡️ Security

| Measure | Implementation |
| :--- | :--- |
| **Password storage** | `bcrypt`, cost factor 10 — never plaintext, including mock mode |
| **Authentication** | Signed JWTs (`HS256`), 7-day expiry, `Authorization: Bearer` |
| **Route protection** | `auth.middleware.js` verifies signature + expiry on every protected request |
| **Brute-force defence** | `express-rate-limit` — 20 requests / 15 min / IP on `/login` and `/register` |
| **CORS** | Locked to `CLIENT_URL` on both REST and Socket.IO — never `*` |
| **HTTP headers** | `helmet` — HSTS, `nosniff`, `X-Frame-Options`, and more |
| **Payload limits** | 40 KB request cap; chat messages capped at 2 000 chars |
| **Memory safety** | Per-room chat history bounded to the last 200 messages |
| **Input validation** | Username charset/length rules; minimum 8-character passwords |
| **Media encryption** | WebRTC mandates **DTLS-SRTP** — media is always encrypted in transit |
| **Secret hygiene** | All secrets are environment variables; `.env` is git-ignored, `.env.example` documents every key |

> [!NOTE]
> **On "end-to-end encryption":** WebRTC media is always encrypted in transit via DTLS-SRTP, and in this mesh topology media never traverses the server. That is genuinely strong — but it is not the same as application-layer E2EE with independently verified keys. The UI states this accurately rather than overclaiming.

---

## ⚡ Performance

- **Route-level code splitting** — `React.lazy` + `Suspense`; the landing page no longer ships the video-call bundle
- **Gzip compression** on all API responses
- **Memoised video tiles** — `React.memo` prevents re-rendering every participant on unrelated state changes
- **Direct P2P media** — no server relay hop for audio/video
- **STUN + TURN fallback** — connections succeed behind restrictive NATs instead of hanging
- **Static CDN delivery** — the SPA is served from Vercel's global edge network

---

## 🛠️ Tech Stack

**Frontend** — React 18 · React Router 6 · Material-UI 5 · Emotion · Axios · Socket.IO Client · native `RTCPeerConnection`

**Backend** — Node.js · Express 4 · Socket.IO 4 · Mongoose 8 · jsonwebtoken · bcrypt · helmet · compression · express-rate-limit

**Infrastructure** — Vercel (frontend) · Render (backend) · MongoDB Atlas (database)

---

## 🚀 Local Development

### Prerequisites
Node.js **v16+** · npm · a MongoDB connection string *(optional — see Mock Mode)*

### Installation

```bash
git clone https://github.com/AYUSHSAINI9876/ZConnect.git
cd ZConnect
npm run install-all
```

### Configuration

**`backend/.env`** — copy from `backend/.env.example`:

```env
MONGO_URL=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/zconnect?retryWrites=true&w=majority
PORT=8000
JWT_SECRET=<generate with the command below>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
```

Generate a strong secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**`frontend/.env`** — copy from `frontend/.env.example`:

```env
REACT_APP_BASE_URL=http://localhost:8000
```

### Run

```bash
npm run dev          # backend :8000 + frontend :3000 together
```

Open **http://localhost:3000**.

> [!TIP]
> **Mock Mode** — leave `MONGO_URL` unset and the server starts with in-memory auth so you can explore the UI without a database. Passwords are still bcrypt-hashed; data resets on restart. `JWT_SECRET` is required either way — the server refuses to boot without it.

---

## ⚙️ Environment Variables

### Backend

| Variable | Required | Description |
| :--- | :---: | :--- |
| `MONGO_URL` | ○ | Atlas/Mongo connection string. Omit to run in Mock Mode. |
| `PORT` | ○ | Defaults to `8000`. Render injects this automatically. |
| `JWT_SECRET` | ● | Signing key. Server exits if missing. |
| `JWT_EXPIRES_IN` | ○ | Token lifetime. Defaults to `7d`. |
| `CLIENT_URL` | ● | Exact frontend origin allowed by CORS + Socket.IO. |

### Frontend

| Variable | Required | Description |
| :--- | :---: | :--- |
| `REACT_APP_BASE_URL` | ● | Backend base URL. **Compiled in at build time.** |
| `REACT_APP_TURN_URLS` | ○ | Custom TURN servers (comma-separated). |
| `REACT_APP_TURN_USERNAME` | ○ | TURN username. |
| `REACT_APP_TURN_CREDENTIAL` | ○ | TURN credential. |

> [!WARNING]
> `REACT_APP_*` values are **baked into the JavaScript bundle at build time**, not read at runtime. Changing one in the Vercel dashboard has no effect until you trigger a rebuild.

---

## 📦 Deploying Your Own

### 1 · MongoDB Atlas
Create a free **M0** cluster → add a database user → set Network Access to `0.0.0.0/0` (cloud hosts have no fixed IP) → copy the connection string and insert your database name before the `?`.

### 2 · Backend → Render
**New → Blueprint** → select this repo. The included [`render.yaml`](./render.yaml) configures build, start command, and health check automatically. Provide `MONGO_URL` when prompted; `JWT_SECRET` is generated for you.

### 3 · Frontend → Vercel
**Add New → Project** → import this repo → set **Root Directory to `frontend`** → add `REACT_APP_BASE_URL` pointing at your Render URL → Deploy. [`frontend/vercel.json`](./frontend/vercel.json) handles SPA routing so deep links don't 404.

### 4 · Close the loop
Set `CLIENT_URL` on Render to your Vercel URL. **Without this, CORS rejects every request from your own frontend.**

### Continuous deployment
Both platforms watch `main`. After the initial setup, `git push` redeploys **both** automatically — verified end-to-end. Only environment variables, secrets, and domain changes require manual dashboard updates.

---

## 🧪 Testing

```bash
cd frontend && npm test -- --watchAll=false
```

Full manual QA — auth flows, protected routes, rate limiting, mock-mode fallback, and a two-browser call walkthrough — is documented in **[TESTING.md](./TESTING.md)**.

Lint before pushing (Vercel builds with `CI=1`, where CRA treats warnings as **errors**):

```bash
cd frontend && npx eslint src --ext .js
```

---

## 📁 Project Structure

```
ZConnect/
├── backend/
│   └── src/
│       ├── app.js                    # Express setup, helmet, CORS, health, bootstrap
│       ├── controllers/
│       │   ├── user.controller.js    # Register, login, history (JWT issuance)
│       │   └── socketManager.js      # Socket.IO rooms, signalling relay, chat
│       ├── middleware/
│       │   └── auth.middleware.js    # Bearer token verification
│       ├── models/                   # Mongoose schemas
│       └── routes/                   # Route + rate-limiter wiring
├── frontend/
│   ├── public/                       # Icons, manifest, SPA shell
│   └── src/
│       ├── pages/                    # Landing, Auth, Home, History, VideoMeet
│       ├── contexts/                 # Auth, Theme, Notification providers
│       ├── components/               # ErrorBoundary, RemoteVideoTile
│       └── utils/                    # JWT decode, ICE config, code generator, route guard
├── render.yaml                       # Render Blueprint (backend)
└── TESTING.md                        # Manual QA script
```

---

## 🗺️ Roadmap

- [ ] SFU integration (LiveKit / mediasoup) for large meetings
- [ ] Refresh-token rotation with server-side revocation
- [ ] Meeting recording
- [ ] Virtual backgrounds & noise suppression
- [ ] Waiting room and host moderation controls
- [ ] Password reset via email

---

## 👤 Author

**Ayush Kumar Saini** — B.S.(Hons.) Chemistry, IIT Kharagpur

[![GitHub](https://img.shields.io/badge/GitHub-AYUSHSAINI9876-181717?style=flat-square&logo=github)](https://github.com/AYUSHSAINI9876)

---

<div align="center">

**[🚀 Try ZConnect Live](https://z-connect-beige.vercel.app)**

Made with ❤️ by **Ayush Saini**

</div>
