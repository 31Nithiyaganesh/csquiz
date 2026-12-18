// In-memory SSE subscriber registry keyed by roomCode
const subscribers = new Map();

function addSubscriber(roomCode, res) {
  const code = roomCode.toUpperCase();
  if (!subscribers.has(code)) {
    subscribers.set(code, new Set());
  }
  subscribers.get(code).add(res);

  res.on('close', () => {
    const set = subscribers.get(code);
    if (set) {
      set.delete(res);
      if (set.size === 0) {
        subscribers.delete(code);
      }
    }
  });
}

function broadcastRoomEvent(roomCode, eventType, payload) {
  const code = roomCode.toUpperCase();
  const set = subscribers.get(code);
  if (!set || set.size === 0) return;

  const data = JSON.stringify({
    type: eventType,
    roomCode: code,
    payload,
    timestamp: new Date().toISOString(),
  });

  for (const res of set) {
    try {
      res.write(`event: ${eventType}\n`);
      res.write(`data: ${data}\n\n`);
    } catch {
      // Ignore broken pipe; close listener cleans up
    }
  }
}

module.exports = {
  addSubscriber,
  broadcastRoomEvent,
};
