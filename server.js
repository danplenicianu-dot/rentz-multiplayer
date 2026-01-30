const express = require("express");
const http = require("http");
const path = require("path");
const WebSocket = require("ws");

const app = express();
const PUBLIC_DIR = path.join(__dirname, "public");
app.use(express.static(PUBLIC_DIR));

const server = http.createServer(app);

// --- Rooms state (in-memory MVP) ---
// Room: { code, clients: Map(ws -> {name, slot, isHost}), slots: Array(4) of ws|null, hostWs }
const rooms = new Map();

function getRoom(code) {
  code = String(code || "").trim().toUpperCase();
  if (!rooms.has(code)) {
    rooms.set(code, { code, clients: new Map(), slots: [null, null, null, null], hostWs: null });
  }
  return rooms.get(code);
}
function roomPresence(room) {
  const out = [];
  for (let s = 0; s < 4; s++) {
    const ws = room.slots[s];
    const client = ws ? room.clients.get(ws) : null;
    out.push({ slot: s, name: client?.name || `Player ${s+1}`, connected: !!ws });
  }
  return out;
}
function broadcast(room, obj, exceptWs=null) {
  const msg = JSON.stringify(obj);
  for (const ws of room.clients.keys()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    if (exceptWs && ws === exceptWs) continue;
    try { ws.send(msg); } catch {}
  }
}
function cleanupWs(ws) {
  const meta = ws.__meta;
  if (!meta) return;
  const { roomCode, slot } = meta;
  const room = rooms.get(roomCode);
  if (!room) return;

  room.clients.delete(ws);
  if (slot != null && room.slots[slot] === ws) room.slots[slot] = null;
  if (room.hostWs === ws) room.hostWs = null;

  // if host left, pick first connected as new host (MVP)
  if (!room.hostWs) {
    for (let s=0;s<4;s++){
      const cand = room.slots[s];
      if (cand && cand.readyState === WebSocket.OPEN) { room.hostWs = cand; break; }
    }
  }

  broadcast(room, { t:"presence", room: room.code, presence: roomPresence(room), hostSlot: room.hostWs ? room.clients.get(room.hostWs)?.slot ?? null : null });

  // remove empty room
  if (room.clients.size === 0) rooms.delete(roomCode);
}

const wss = new WebSocket.Server({ server, path: "/ws" });

wss.on("connection", (ws) => {
  ws.__meta = null;

  ws.on("message", (data) => {
    let msg;
    try { msg = JSON.parse(String(data)); } catch { return; }
    const t = msg.t;

    if (t === "join") {
      const roomCode = String(msg.room || "").trim().toUpperCase();
      const name = String(msg.name || "Player").trim().slice(0,24) || "Player";
      const wantHost = !!msg.wantHost;

      if (!roomCode) {
        ws.send(JSON.stringify({ t:"err", reason:"missing_room" }));
        return;
      }

      const room = getRoom(roomCode);

      // choose slot: first free
      let slot = null;
      for (let s=0;s<4;s++){ if (!room.slots[s]) { slot = s; break; } }
      if (slot == null) {
        ws.send(JSON.stringify({ t:"err", reason:"room_full" }));
        return;
      }

      // register
      room.slots[slot] = ws;
      room.clients.set(ws, { name, slot, isHost:false });
      ws.__meta = { roomCode, slot };

      // host assignment
      if (!room.hostWs || wantHost) room.hostWs = ws;
      if (room.hostWs === ws) room.clients.get(ws).isHost = true;

      ws.send(JSON.stringify({ t:"joined", room: room.code, slot, isHost: room.hostWs === ws }));

      broadcast(room, { t:"presence", room: room.code, presence: roomPresence(room), hostSlot: room.hostWs ? room.clients.get(room.hostWs)?.slot ?? null : null });

      return;
    }

    // must be joined
    const meta = ws.__meta;
    if (!meta) return;
    const room = rooms.get(meta.roomCode);
    if (!room) return;
    const isHost = (room.hostWs === ws);

    if (t === "intent") {
      // forward to host only
      if (!room.hostWs || room.hostWs.readyState !== WebSocket.OPEN) return;
      const payload = { t:"intent", fromSlot: meta.slot, room: room.code, intent: msg.intent || null };
      try { room.hostWs.send(JSON.stringify(payload)); } catch {}
      return;
    }

    if (t === "state") {
      // host broadcasts authoritative state to everyone
      if (!isHost) return;
      broadcast(room, { t:"state", room: room.code, state: msg.state || null });
      return;
    }

    if (t === "ping") {
      ws.send(JSON.stringify({ t:"pong", at: Date.now() }));
      return;
    }
  });

  ws.on("close", () => cleanupWs(ws));
  ws.on("error", () => cleanupWs(ws));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Rentz Multiplayer MVP running on http://localhost:${PORT}`);
  console.log(`WebSocket endpoint: ws(s)://<host>/ws`);
});
