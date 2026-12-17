import { WebSocketServer } from 'ws';
import { Room } from './room.mjs';

export function serveRooms(server) {
  const rooms = new Map();
  const wss = new WebSocketServer({ server, path: '/coop', maxPayload: 32768, perMessageDeflate: false });
  function remove(room) {
    rooms.delete(room.id);
    room.close();
  }
  const tick = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) if (!room.tick(now)) remove(room);
  }, 50);
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.alive || (!socket.joined && Date.now() - socket.since > 10000)) socket.terminate();
      else { socket.alive = false; socket.ping(); }
    }
  }, 10000);

  wss.on('connection', socket => {
    socket.on('error', () => socket.terminate());
    if (wss.clients.size > 200) return socket.close(1013);
    socket.since = Date.now();
    socket.alive = true;
    socket.on('pong', () => { socket.alive = true; });
    let room, role, count = 0, start = Date.now();
    function detach(explicit) {
      if (!role || room.members[role] !== socket || !rooms.has(room.id)) return;
      if (explicit && !room.finished && role === 'host') remove(room);
      else if (explicit && room.finished && !room.members[role === 'host' ? 'guest' : 'host']) remove(room);
      else room.disconnect(role, explicit);
    }
    socket.on('close', () => detach(false));
    socket.on('message', (raw, binary) => {
      if (socket.readyState !== 1) return;
      if (Date.now() - start > 1000) { start = Date.now(); count = 0; }
      if (binary || ++count > 40 || (role && raw.length > 256)) return socket.close(1008);
      try {
        const msg = JSON.parse(raw.toString());
        if (!role) {
          if (msg.type === 'create') {
            if (rooms.size >= 100) throw Error('busy');
            room = new Room(msg);
            rooms.set(room.id, room);
          } else if (msg.type === 'join' || msg.type === 'resume') {
            room = rooms.get(msg.room);
            if (!room) throw Error('expired');
          } else throw Error('invalid');
          role = room.connect(socket, msg);
          socket.joined = true;
        } else if (room.members[role] === socket && rooms.has(room.id)) {
          if (msg.type === 'leave') { detach(true); socket.close(); }
          else room.handle(role, msg);
        }
      } catch (e) {
        const reason = ['expired', 'busy', 'full'].includes(e.message) ? e.message : 'invalid';
        socket.send(JSON.stringify({ type: 'error', reason }));
        socket.close(1008);
      }
    });
  });
  server.on('close', () => {
    clearInterval(tick);
    clearInterval(heartbeat);
    for (const room of rooms.values()) remove(room);
    wss.close();
  });
}
