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

-   **Frontend:** React.js, Material-UI (MUI), Socket.io-client, WebRTC (Simple-Peer)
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
Create a `.env` file in the `backend` folder:
```env
PORT=8000
MONGO_URL=your_mongodb_connection_string
# Example: mongodb+srv://user:pass@cluster.mongodb.net/zconnect
```
> [!TIP]
> If your database connection fails, the server will automatically start in **Mock Mode** (In-Memory Auth) so you can still test the UI.

#### 💻 Frontend (`/frontend/.env`)
Create a `.env` file in the `frontend` folder:
```env
REACT_APP_BASE_URL=http://localhost:8000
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

## 🛡️ Security Features
-   **Password Hashing:** Uses `Bcrypt.js` for secure storage.
-   **JWT Authorization:** Secure API endpoints protecting user data.
-   **CORS Configuration:** Restricts unauthorized cross-origin requests.

---

## 👤 Author
**Ayush Saini**
-   GitHub: [@AYUSHSAINI9876](https://github.com/AYUSHSAINI9876)
-   LinkedIn: [Ayush Saini](https://www.linkedin.com/in/ayush-saini-03a0a3226/)

---

⭐ *If you like this project, please give it a star on GitHub!*
