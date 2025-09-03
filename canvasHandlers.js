import { broadcast } from "./broadcast.js";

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

export const canvasHandlers = {
  handleDraw,
};
