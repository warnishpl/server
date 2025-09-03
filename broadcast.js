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
