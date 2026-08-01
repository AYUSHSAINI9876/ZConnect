# 🚀 ZConnect - Modern Video Conferencing Platform

ZConnect is a premium, full-stack video conferencing application designed for seamless communication. It leverages **WebRTC** for real-time video/audio, **Socket.io** for signaling, and a modern **React** frontend with a stunning glassmorphism UI.

---

## 📸 Project Showcases

### ✨ Landing Page
*Welcome to the future of communication.*
![Landing Page](./screenshots/landing.png)

### 📊 User Dashboard
*Manage your meetings and start new sessions instantly.*
![Dashboard](./screenshots/dashboard.png)

### 🤝 Joining a Meeting
*Seamlessly join meetings using unique codes.*
![Join Meeting](./screenshots/join_meeting.png)

### 🎥 Live Video Session
*High-quality video, audio, and real-time collaboration.*
![Video Call](./screenshots/video_call.png)

### 📜 Meeting History
*Keep track of all your past interactions.*
![History](./screenshots/history.png)

---

## ✨ Key Features

-   **💎 Premium Glassmorphism UI:** A sleek, modern aesthetic with smooth animations and responsive design.
-   **🎥 High-Quality Video Meetings:** Low-latency video and audio powered by WebRTC.
-   **💬 Real-time Chat:** Integrated messaging during live sessions.
-   **🖥️ Screen Sharing:** Share your presentations or screen with one click.
-   **🔐 Secure Authentication:** JWT-based login and signup system with password hashing (Bcrypt).
-   **🕒 Meeting History:** View and track your previous meeting codes and logs.
-   **🛠️ Developer Mock Mode:** Built-in in-memory fallback for local development if MongoDB is unavailable.

---

## 🛠️ Tech Stack

-   **Frontend:** React.js, Material-UI (MUI), Socket.io-client, native WebRTC (`RTCPeerConnection`)
-   **Backend:** Node.js, Express.js, Socket.io
-   **Database:** MongoDB (via Mongoose)
-   **Authentication:** JWT (JSON Web Tokens), Bcrypt.js
-   **State Management:** React Context API

---

## 🚀 Getting Started

Follow these steps to set up the project locally.

### 1️⃣ Prerequisites
-   **Node.js** (v16.0.0 or higher)
-   **npm** or **yarn**
-   **MongoDB** (Atlas account or local installation)

### 2️⃣ Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/AYUSHSAINI9876/ZConnect.git
cd ZConnect

# Install Backend dependencies
cd backend
npm install

# Install Frontend dependencies
cd ../frontend
npm install
```

### 3️⃣ Environment Configuration

#### 🌐 Backend (`/backend/.env`)
Copy `backend/.env.example` to `backend/.env` and fill it in:
```env
PORT=8000
MONGO_URL=your_mongodb_connection_string
# Example: mongodb+srv://user:pass@cluster.mongodb.net/zconnect

# Sign/verify JWTs. Generate your own:
#   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d

# Must match the origin the frontend is served from (CORS + Socket.IO)
CLIENT_URL=http://localhost:3000
```
> [!TIP]
> If `MONGO_URL` is missing or the connection fails, the server automatically starts in **Mock Mode** (in-memory auth, no persistence) so you can still test the UI. `JWT_SECRET` is required either way — the server refuses to start without it.

#### 💻 Frontend (`/frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
```env
REACT_APP_BASE_URL=http://localhost:8000

# Optional — overrides the built-in free OpenRelay TURN fallback used for
# WebRTC NAT traversal. See frontend/.env.example for details.
# REACT_APP_TURN_URLS=turn:your-turn-host:3478
# REACT_APP_TURN_USERNAME=your_turn_username
# REACT_APP_TURN_CREDENTIAL=your_turn_credential
```

### 4️⃣ Running the App

**Start Backend:**
```bash
cd backend
npm run dev
```

**Start Frontend:**
```bash
cd frontend
npm start
```

The app will be live at `http://localhost:3000`.

---

## 🧪 Testing

See [TESTING.md](./TESTING.md) for the full step-by-step manual verification script (auth flows, protected routes, rate limiting, mock-mode fallback, a real two-tab video call, and the automated smoke tests).

Quick automated check:
```bash
cd frontend
npm test -- --watchAll=false
```

---

## 🛡️ Security Features
-   **Real JWT Authentication:** Signed, expiring (`JWT_EXPIRES_IN`) tokens verified server-side via `Authorization: Bearer` headers — not a bare random string.
-   **Password Hashing:** `bcrypt` for all stored passwords, including Mock Mode.
-   **Rate Limiting:** `/login` and `/register` are throttled per-IP to slow brute-force attempts.
-   **Locked-down CORS:** Both the REST API and Socket.IO only accept requests from `CLIENT_URL`, not `*`.
-   **Security Headers:** `helmet` is applied to every response.
-   **Response Compression:** `compression` (gzip) reduces API payload latency.

---

## 👤 Author
**Ayush Saini**
-   GitHub: [@AYUSHSAINI9876](https://github.com/AYUSHSAINI9876)
---

<p align="center">
  Made with ❤️ by <b>Ayush Saini</b>
</p>
