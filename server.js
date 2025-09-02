import { WebSocketServer } from "ws";
import { randomUUID } from "crypto";
import readline from "readline";
import { handleConsoleInput } from "./commands.js";
import {
  handleJoinRoom,
  handleLeaveRoom,
  handleMessage,
  handleDraw,
  broadcast,
  broadcastUsersList,
  broadcastRoomsList,
  addRoom,
} from "./roomHandlers.js";

const PORT = 8080;
const wss = new WebSocketServer({ port: PORT });

// Map<roomId, { name: string, clients: Set<WebSocket> }>
const rooms = new Map();
addRoom("Room1", rooms);
addRoom("Room2", rooms);

// Nasłuchuje nowych połączeń WebSocket
wss.on("connection", (ws) => {
  ws.id = randomUUID(); // unikalne ID połączenia
  ws.room = null; // aktualny pokój klienta
  ws.user = null; // nazwa użytkownika

  console.log(`New connection: ${ws.id}`);

  // Obsługa wiadomości przychodzących od klienta
  ws.on("message", (msg) => {
    let event;
    try {
      event = JSON.parse(msg);
    } catch {
      console.error("Invalid JSON:", msg);
      return;
    }

    switch (event.type) {
      case "joinRoom":
        handleJoinRoom(ws, event.payload, rooms);
        break;
      case "leaveRoom":
        handleLeaveRoom(ws, event.payload, rooms);
        break;
      case "message":
        handleMessage(ws, event.payload, rooms);
        break;
      case "draw":
        handleDraw(ws, event.payload, rooms);
        break;
      default:
        console.warn("Unknown event:", event.type);
    }
  });

  // Obsługa rozłączenia klienta
  ws.on("close", () => {
    console.log(`${ws.user || ws.id} disconnected`);
    if (ws.room && rooms.has(ws.room)) {
      const roomObj = rooms.get(ws.room);
      roomObj.clients.delete(ws);

      broadcast(
        ws.room,
        {
          type: "system",
          payload: { text: `${ws.user || "Anon"} disconnected.` },
        },
        ws,
        rooms
      );

      broadcastUsersList(ws.room, rooms);
      broadcastRoomsList(rooms);
    }
  });
});

console.log(`WebSocket server running on ws://localhost:${PORT}`);
console.log(`Type "/help" for available commands.`);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.on("line", (input) => {
  handleConsoleInput(input, rooms);
});
