// roomHandlers.js
import { trimString } from "./helpers.js";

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

    broadcast(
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
  broadcast(
    room,
    { type: "system", payload: { text: `${ws.user} joined the room.` } },
    ws,
    rooms
  );

  broadcastUsersList(room, rooms);
  broadcastRoomsList(rooms);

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

// Zwraca unikalny nick
function getUniqueNickname(user, roomClients) {
  let nickname = user;
  let counter = 1;

  // Sprawdza, czy nick już istnieje
  const isTaken = (name) => {
    for (const client of roomClients) {
      if (client.user === name) return true;
    }
    return false;
  };

  while (isTaken(nickname)) {
    nickname = `${user}#${counter}`;
    counter++;
  }

  return nickname;
}

// Opuszczenie pokoju
export function handleLeaveRoom(ws, payload, rooms) {
  const { room } = payload;
  if (rooms.has(room)) {
    const roomObj = rooms.get(room);
    roomObj.clients.delete(ws);

    broadcast(
      room,
      { type: "system", payload: { text: `${ws.user} left the room.` } },
      ws,
      rooms
    );

    if (ws.room && rooms.has(ws.room)) {
      broadcastUsersList(ws.room, rooms);
    }
    broadcastRoomsList(rooms);
  }
  ws.room = null;
}

// Wysyla wiadomosci w pokoju
export function handleMessage(ws, payload, rooms) {
  if (!ws.room) return;
  let { text } = payload;
  text = trimString(text);
  console.log(`[${ws.room}] ${ws.user}: ${text}`);
  broadcast(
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

// Rysowanie
export function handleDraw(ws, payload, rooms) {
  if (!ws.room) return;
  const { pos, color, lineWidth, action } = payload;
  broadcast(
    ws.room,
    {
      type: "draw",
      payload: {
        pos,
        color,
        lineWidth,
        action,
      },
    },
    ws,
    rooms
  );
}

//Dodaje nowy pokoj
export function addRoom(room, rooms) {
  if (rooms.has(room)) return;
  rooms.set(room, { name: room, clients: new Set() });
  broadcastRoomsList(rooms);
}

// Usuwa pokoj jesli jest pusty
export function deleteRoom(roomId, rooms) {
  if (!rooms.has(roomId)) return;
  const roomObj = rooms.get(roomId);
  if (roomObj.clients.size !== 0) {
    console.log("Cannot delete non-empty room.");
    console.log(`Room ${roomId} is not empty.`);
  } else {
    rooms.delete(roomId);
    broadcastRoomsList(rooms);
    console.log(`Room ${roomId} has been closed.`);
  }
}

// Wysyla wiadomosc do wszystkich klientow w pokoju
export function broadcast(roomId, data, excludeClient = null, rooms) {
  if (!rooms.has(roomId)) return;
  const { clients } = rooms.get(roomId);

  for (const client of clients) {
    if (client.readyState === 1 && client !== excludeClient) {
      client.send(JSON.stringify(data));
    }
  }
}

// Lista userów w pokoju
export function broadcastUsersList(roomId, rooms) {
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
export function broadcastRoomsList(rooms) {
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
