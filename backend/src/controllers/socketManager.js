import { Server } from "socket.io";

let connections = {};
let messages = {};
let timeOnline = {};

const MAX_MESSAGE_LENGTH = 2000;
const MAX_STORED_MESSAGES_PER_ROOM = 200;

export const connectToSocket = (server) => {
  /**
   * Initializes and configures the Socket.IO server.
   * Handles real-time WebRTC signaling and chat messaging.
   * 
   * @param {Object} server - The HTTP server instance to attach Socket.IO to.
   * @returns {Object} io - The initialized Socket.IO server instance.
   * 
   * Events Handled:
   * - "connection": Triggered when a new user connects.
   * - "join-call": Adds a user to a specific call/room and notifies others.
   * - "signal": Relays WebRTC signaling data between peers.
   * - "chat-message": Broadcasts chat messages to everyone in the room.
   * - "disconnect": Cleans up user data and notifies others in the room when a user leaves.
   */
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log("SOMETHING CONNECTED");

    socket.on("join-call", (path) => {
      if (connections[path] === undefined) {
        connections[path] = [];
      }
      connections[path].push(socket.id);

      timeOnline[socket.id] = new Date();

      // connections[path].forEach(elem => {
      //     io.to(elem)
      // })

      for (let a = 0; a < connections[path].length; a++) {
        io.to(connections[path][a]).emit(
          "user-joined",
          socket.id,
          connections[path]
        );
      }
      if (messages[path] !== undefined) {
        for (let a = 0; a < messages[path].length; ++a) {
          io.to(socket.id).emit(
            "chat-message",
            messages[path][a]["data"],
            messages[path][a]["sender"],
            messages[path][a]["socket-id-sender"]
          );
        }
      }
    });
    socket.on("signal", (toId, message) => {
      io.to(toId).emit("signal", socket.id, message);
    });
    socket.on("chat-message", (data, sender) => {
      if (typeof data !== "string" || !data.trim() || typeof sender !== "string") return;
      const trimmedData = data.slice(0, MAX_MESSAGE_LENGTH);
      const trimmedSender = sender.slice(0, 100);

      const [matchingRoom, found] = Object.entries(connections).reduce(
        ([room, isFound], [roomKey, roomValue]) => {
          if (!isFound && roomValue.includes(socket.id)) {
            return [roomKey, true];
          }

          return [room, isFound];
        },
        ["", false]
      );
      if (found === true) {
        if (messages[matchingRoom] === undefined) {
          messages[matchingRoom] = [];
        }

        messages[matchingRoom].push({
          sender: trimmedSender,
          data: trimmedData,
          "socket-id-sender": socket.id,
        });
        // Bound memory growth for long-running rooms — keep only the most recent messages.
        if (messages[matchingRoom].length > MAX_STORED_MESSAGES_PER_ROOM) {
          messages[matchingRoom] = messages[matchingRoom].slice(-MAX_STORED_MESSAGES_PER_ROOM);
        }

        connections[matchingRoom].forEach((elem) => {
          io.to(elem).emit("chat-message", trimmedData, trimmedSender, socket.id);
        });
      }
    });
    socket.on("disconnect", () => {
      var diffTime = Math.abs(timeOnline[socket.id] - new Date());
      var key;
      for (const [k, v] of JSON.parse(
        JSON.stringify(Object.entries(connections))
      )) {
        for (let a = 0; a < v.length; ++a) {
          if (v[a] === socket.id) {
            key = k;
            for (let a = 0; a < connections[key].length; ++a) {
              io.to(connections[key][a]).emit("user-left", socket.id);
            }
            var index = connections[key].indexOf(socket.id);
            connections[key].splice(index, 1);
            if (connections[key].length === 0) {
              delete connections[key];
            }
          }
        }
      }
    });
  });
  return io;
};
