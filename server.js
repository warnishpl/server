import { WebSocketServer } from "ws";
import { randomUUID } from "crypto";
import readline from "readline";
import { handleConsoleInput } from "./commands.js";
import { roomHandlers } from "./roomHandlers.js";
import { canvasHandlers } from "./canvasHandlers.js";
import { broadcast } from "./broadcast.js";

const PORT = 8080;
const wss = new WebSocketServer({ port: PORT });

const handlers = {
  joinRoom: roomHandlers.handleJoinRoom,
  leaveRoom: roomHandlers.handleLeaveRoom,
  message: roomHandlers.handleMessage,
  broadcast: broadcast,
  broadcastAvailableRooms: roomHandlers.handleBroadcastAvailableRooms,
  broadcastUserListInRoom: roomHandlers.handleBroadcastUserListInRoom,
  addRoom: roomHandlers.handleAddRoom,
  deleteRoom: roomHandlers.handleDeleteRoom,

  draw: canvasHandlers.handleDraw,
  // clearCanvas: canvasHandlers.handleClearCanvas       serwer -> klienci

  // joinQueue: gameHandlers.handleJoinQueue,          klient -> serwer
  // guess: gameHandlers.handleGuess,                  klient -> serwer
  // updateQueue: gameHandlers.handleUpdateQueue,      serwer -> klienci
  // startRound: gameHandlers.handleStartRound,        serwer -> klienci
  // correctGuess: gameHandlers.handleCorrectGuess,    serwer -> klienci
  // endRound: gameHandlers.handleEndRound,            serwer -> klienci
};

// Map<roomId, { name: string, clients: Set<WebSocket> }>
const rooms = new Map();
roomHandlers.handleAddRoom("Room1", rooms);
roomHandlers.handleAddRoom("Room2", rooms);

// Nasłuchuje nowych połączeń WebSocket
wss.on("connection", (ws) => {
  ws.id = randomUUID(); // unikalne ID połączenia
  ws.room = null; // aktualny pokój klienta
  ws.user = null; // nazwa użytkownika

  console.log(`New connection: ${ws.id}`);

  ws.on("message", (msg) => {
    let event;
    try {
      event = JSON.parse(msg);
    } catch {
      console.error("Invalid JSON:", msg);
      return;
    }

    const handler = handlers[event.type];
    if (handler) {
      handler(ws, event.payload, rooms);
    } else {
      console.warn("Unknown event type:", event.type);
    }
  });

  // Obsługa rozłączenia klienta
  ws.on("close", () => {
    console.log(`${ws.user || ws.id} disconnected`);
    if (ws.room) roomHandlers.handleLeaveRoom(ws, { room: ws.room }, rooms);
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
