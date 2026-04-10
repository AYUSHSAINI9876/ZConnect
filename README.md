# 🚀 ZConnect - Modern Video Conferencing Platform

ZConnect is a premium, full-stack video conferencing application built for seamless communication. It leverages WebRTC for real-time video/audio, Socket.io for signaling, and a modern React frontend with a sleek, dark-themed UI.

---

## 📸 Screenshots

### Landing Page
![Landing Page](./screenshots/landing.png)

### Dashboard
![Dashboard](./screenshots/dashboard.png)

### Video Call
![Video Call](./screenshots/video_call.png)

---

## ✨ Features

-   **High-Quality Video Meetings:** Smooth, low-latency video and audio powered by WebRTC.
-   **Real-time Chat:** Communicate with participants during the call.
-   **Screen Sharing:** Share your screen or specific windows effortlessly.
-   **Meeting History:** Securely track and view your past meetings.
-   **Universal Authentication:** Secure Sign-up and Login system with JWT.
-   **Responsive Design:** Optimized for both Desktop and Mobile browsers.
-   **Glassmorphism UI:** Stunning, modern aesthetic with smooth animations.

---

## 🛠️ Tech Stack

-   **Frontend:** React.js, Material-UI, Socket.io-client, WebRTC
-   **Backend:** Node.js, Express.js, Socket.io
-   **Database:** MongoDB (via Mongoose)
-   **Authentication:** JWT (JSON Web Tokens), Bcrypt.js
-   **Styling:** CSS3, Glassmorphism design principles

---

## 🚀 Getting Started

Follow these steps to get the project up and running on your local machine.

### 1. Prerequisites

-   **Node.js** (v16 or higher)
-   **npm** or **yarn**
-   **MongoDB** (Local or Atlas)

### 2. Installation

Clone the repository and install dependencies for both frontend and backend:

```bash
# Clone the repository
git clone https://github.com/AYUSHSAINI9876/ZConnect.git
cd ZConnect

# Install all dependencies (Backend & Frontend)
npm run install-all
```

### 3. Environment Configuration

Create a `.env` file in the `backend` directory:

```env
# backend/.env
PORT=8000
MONGO_URL=your_mongodb_connection_string
```

Create a `.env` file in the `frontend` directory:

```env
# frontend/.env
REACT_APP_BASE_URL=http://localhost:8000
```

### 4. Running the Application

To run both the **Frontend** and **Backend** concurrently with a single command:

```bash
# From the root directory
npm run dev
```

The application will be accessible at:
-   **Frontend:** `http://localhost:3000`
-   **Backend (API):** `http://localhost:8000`

---

## 📂 Project Structure

```text
ZConnect/
├── backend/          # Express API & Socket.io Server
│   ├── src/          # Source code
│   └── .env          # Backend environment variables
├── frontend/         # React Application
│   ├── src/          # Components, Contexts, Styles
│   └── .env          # Frontend environment variables
├── screenshots/      # Project mockups and screenshots
└── package.json      # Root manager for both modules
```

---

## 🛡️ Security

-   Password hashing using **Bcrypt**.
-   State management with **React Context API**.
-   Secure signaling with **Socket.io**.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 👤 Author

**Ayush Saini**
-   GitHub: [@AYUSHSAINI9876](https://github.com/AYUSHSAINI9876)
