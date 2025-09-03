import { roomHandlers } from "./roomHandlers.js";
// Funkcja do obslugi linii wpisanej w konsoli
// Rozpoznaje komendy administratora zaczynajace sie od "/" i wykonuje odpowiednie akcje
export function handleConsoleInput(input, rooms) {
  if (!input.startsWith("/")) {
    return;
  }

  const [command, ...args] = input.slice(1).split(" ");

  if (command === "room") {
    if (args.length === 0) {
      // /room -> show all rooms
      showAllRooms(rooms);
      return;
    }

    const roomId = args[0];

    // /room <roomId> add
    if (args[1] === "add") {
      if (rooms.has(roomId)) {
        console.log(`Room ${roomId} already exists.`);
        return;
      }

      roomHandlers.addRoom(roomId, rooms);
      console.log(`Room ${roomId} has been added.`);
      return;
    }

    // /room <roomId> delete
    if (args[1] === "delete") {
      if (!rooms.has(roomId)) {
        console.log(`Room ${roomId} does not exist.`);
        return;
      }

      roomHandlers.deleteRoom(roomId, rooms);

      return;
    }

    // /room <roomId> -> show users in room
    showUsersInRoom(roomId, rooms);
  } else if (command === "user") {
    if (args.length === 0) {
      showAllUsers(rooms);
      return;
    }

    const nick = args[0];

    // /user <nick> move <roomId>
    if (args[1] === "move" && args[2]) {
      moveUserToRoom(nick, args[2], rooms);
      return;
    }

    // domyślnie -> pokaż info
    showUser(nick, rooms);
  } else if (command === "clear") {
    console.clear();
  } else if (command === "broadcast") {
    if (args.length === 0) {
      console.log("Usage: /broadcast [roomId] <message>  - roomId is optional");
      return;
    }

    const firstArg = args[0];
    const message = args.slice(1).join(" ");

    if (rooms.has(firstArg) && message) {
      sendSystemMessageToRoom(firstArg, message, rooms);
    } else {
      const msg = args.join(" ");
      sendSystemMessageToAll(msg, rooms);
    }
  } else if (command === "help") {
    showHelp();
  } else {
    console.log("Unknown command:", input);
  }
}

// Funkcja wyswietlajaca informacje o konkretnym uzytkowniku
export function showUser(nick, rooms) {
  let found = false;
  for (const [roomId, room] of rooms) {
    for (const ws of room.clients) {
      if (ws.user === nick) {
        console.log(`User: ${ws.user}, ID: ${ws.id}, Room: ${roomId}`);
        found = true;
      }
    }
  }
  if (!found) console.log(`User ${nick} not found.`);
}

// Funkcja wyswietlajaca wszystkich uzytkownikow we wszystkich pokojach
export function showAllUsers(rooms) {
  let count = 0;
  for (const [roomId, room] of rooms) {
    for (const ws of room.clients) {
      console.log(`User: ${ws.user}, ID: ${ws.id}, Room: ${roomId}`);
      count++;
    }
  }
  if (count === 0) console.log("No users connected.");
}

// Funkcja wyswietlajaca wszystkie dostepne pokoje
export function showAllRooms(rooms) {
  if (rooms.size === 0) {
    console.log("No rooms available.");
    return;
  }

  console.log("Available rooms:");
  for (const [id, room] of rooms) {
    console.log(`ID: ${id} Name: ${room.name} Users: ${room.clients.size}`);
  }
}

// Funkcja wyswietlajaca wszystkich uzytkownikow w konkretnym pokoju
export function showUsersInRoom(roomId, rooms) {
  if (!rooms.has(roomId)) {
    console.log(`Room ${roomId} does not exist!`);
    return;
  }

  const room = rooms.get(roomId);
  const users = Array.from(room.clients)
    .map((ws) => ws.user)
    .join(", ");

  if (users.length > 0) {
    console.log(`Users in ${room.name}: ${users}`);
  } else {
    console.log(`Room ${room.name} is empty.`);
  }
}

// Wysyla wiadomosc systemowa do wszystkich klientow w konkretnym pokoju
function sendSystemMessageToRoom(roomId, message, rooms) {
  if (!rooms.has(roomId) || !message) return;

  const room = rooms.get(roomId);
  for (const ws of room.clients) {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify({ type: "system", payload: { text: message } }));
    }
  }
  console.log(`System message sent to room ${roomId}: ${message}`);
}

function sendSystemMessageToAll(message, rooms) {
  if (!message) return;

  for (const [roomId, room] of rooms) {
    for (const ws of room.clients) {
      if (ws.readyState === 1) {
        ws.send(JSON.stringify({ type: "system", payload: { text: message } }));
      }
    }
  }
  console.log(`System message sent to ALL rooms: ${message}`);
}

function moveUserToRoom(nick, newRoomId, rooms) {
  let foundUser = null;
  let oldRoomId = null;

  for (const [roomId, room] of rooms) {
    for (const ws of room.clients) {
      if (ws.user === nick) {
        foundUser = ws;
        oldRoomId = roomId;
        break;
      }
    }
    if (foundUser) break;
  }

  if (!foundUser) {
    console.log(`User ${nick} not found.`);
    return;
  }

  // usuń ze starego pokoju
  roomHandlers.handleLeaveRoom(foundUser, { room: oldRoomId }, rooms);

  // dołącz do nowego
  roomHandlers.handleJoinRoom(foundUser, { user: nick, room: newRoomId }, rooms);

  console.log(`User ${nick} moved from ${oldRoomId} to ${newRoomId}`);
}

function showHelp() {
  console.log("Available commands:");

  // Room
  console.log("/room                       - Show all rooms");
  console.log("/room <roomId>              - Show users in a specific room");
  console.log("/room <roomId> add          - Add a new room");
  console.log("/room <roomId> delete       - Delete an empty room");

  // User
  console.log("/user                       - Show all users");
  console.log("/user <nick>                - Show info about a specific user");
  console.log(
    "/user <nick> move <roomId>  - Move a specific user to another room"
  );

  // Broadcast
  console.log("/broadcast <msg>            - Send system message to all rooms");
  console.log(
    "/broadcast <roomId> <msg>   - Send system message to a specific room"
  );

  // Rest
  console.log("/clear                      - Clear console");
  console.log("/help                       - Show this help message");
}
