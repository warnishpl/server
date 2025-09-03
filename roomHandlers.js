// roomHandlers.js
import { trimString, getUniqueNickname } from "./helpers.js";
import { broadcast as handleBroadcast } from "./broadcast.js";

// Dolaczenie do pokoju
export function handleJoinRoom(ws, payload, rooms) {
  let { room, user } = payload || {};
  room = room.trim() || "Room1";
  user = trimString(user);

  if (/\s/.test(room)) {
    ws.send(
      JSON.stringify({
        type: "error",
        payload: { text: "Room name cannot contain spaces." },
      })
    );
    return;
  }

  if (!user) {
    ws.send(
      JSON.stringify({
        type: "error",
        payload: { text: "Missing username." },
      })
    );
    return;
  }

  // Jesli klient jest juz w jakims pokoju, usuwa go z poprzedniego
  if (ws.room && rooms.has(ws.room)) {
    const prevRoom = rooms.get(ws.room);
    prevRoom.clients.delete(ws);

    handleBroadcast(
      ws.room,
      { type: "system", payload: { text: `${ws.user} left the room.` } },
      ws,
      rooms
    );

    if (prevRoom.clients.size === 0) {
      rooms.delete(ws.room);
      console.log(`Room ${ws.room} has been closed.`);
    }
  }

  // Tworzy nowy pokoj jesli nie istnieje
  if (!rooms.has(room)) {
    rooms.set(room, { name: `${room}`, clients: new Set() });
  }

  const roomClients = rooms.get(room).clients;

  ws.user = getUniqueNickname(user, roomClients);
  ws.room = room;

  roomClients.add(ws);

  console.log(`${ws.user} joined ${room}`);
  handleBroadcast(
    room,
    { type: "system", payload: { text: `${ws.user} joined the room.` } },
    ws,
    rooms
  );

  handleBroadcastUserListInRoom(room, rooms);
  handleBroadcastAvailableRooms(rooms);

  ws.send(
    JSON.stringify({
      type: "loginAck",
      payload: { ack: true, user: ws.user, id: ws.id, room },
    })
  );
  ws.send(
    JSON.stringify({
      type: "clearHistory",
    })
  );
}

// Opuszczenie pokoju
export function handleLeaveRoom(ws, payload, rooms) {
  const { room } = payload;
  if (rooms.has(room)) {
    const roomObj = rooms.get(room);
    roomObj.clients.delete(ws);

    handleBroadcast(
      room,
      { type: "system", payload: { text: `${ws.user} left the room.` } },
      ws,
      rooms
    );

    if (ws.room && rooms.has(ws.room)) {
      handleBroadcastUserListInRoom(ws.room, rooms);
    }
    handleBroadcastAvailableRooms(rooms);
  }
  ws.room = null;
}

// Wysyla wiadomosci w pokoju
export function handleMessage(ws, payload, rooms) {
  if (!ws.room) return;
  let { text } = payload;
  text = trimString(text);
  console.log(`[${ws.room}] ${ws.user}: ${text}`);
  handleBroadcast(
    ws.room,
    {
      type: "message",
      payload: {
        user: ws.user,
        id: ws.id,
        text,
        time: new Date().toLocaleTimeString(),
      },
    },
    null,
    rooms
  );
}

//Dodaje nowy pokoj
export function handleAddRoom(room, rooms) {
  if (rooms.has(room)) return;
  rooms.set(room, { name: room, clients: new Set() });
  handleBroadcastAvailableRooms(rooms);
}

// Usuwa pokoj jesli jest pusty
export function handleDeleteRoom(roomId, rooms) {
  if (!rooms.has(roomId)) return;
  const roomObj = rooms.get(roomId);
  if (roomObj.clients.size !== 0) {
    console.log("Cannot delete non-empty room.");
    console.log(`Room ${roomId} is not empty.`);
  } else {
    rooms.delete(roomId);
    handleBroadcastAvailableRooms(rooms);
    console.log(`Room ${roomId} has been closed.`);
  }
}

// Lista userów w pokoju
export function handleBroadcastUserListInRoom(roomId, rooms) {
  if (!rooms.has(roomId)) return;
  const { clients } = rooms.get(roomId);
  const users = Array.from(clients).map((c) => ({
    name: c.user,
    id: c.id,
  }));

  const data = { type: "usersList", payload: { users } };

  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(JSON.stringify(data));
    }
  }
}

// Lista pokoi
export function handleBroadcastAvailableRooms(rooms) {
  const roomsArray = Array.from(rooms.entries()).map(([id, roomObj]) => ({
    id,
    name: roomObj.name,
    usersCount: roomObj.clients.size,
  }));

  for (const [, roomObj] of rooms) {
    for (const client of roomObj.clients) {
      if (client.readyState === 1) {
        client.send(
          JSON.stringify({ type: "roomsList", payload: { rooms: roomsArray } })
        );
      }
    }
  }
}

export const roomHandlers = {
  handleJoinRoom,
  handleLeaveRoom,
  handleMessage,
  handleBroadcast,
  handleBroadcastUserListInRoom,
  handleBroadcastAvailableRooms,
  handleAddRoom,
  handleDeleteRoom,
};
