// ============================
// Maysara Relay Server
// ============================

const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

// Maps to track users and group rooms
const rooms = new Map();   // roomName -> Set of clients
const users = new Map();   // username -> ws

wss.on('connection', (ws) => {
  let username = null;

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());

      // Register a new user
      if (msg.type === 'register') {
        username = msg.username;
        users.set(username, ws);
        console.log(`${username} connected`);
        return;
      }

      // Direct message (DM)
      if (msg.type === 'dm' && msg.to && users.has(msg.to)) {
        const peer = users.get(msg.to);
        if (peer.readyState === WebSocket.OPEN) peer.send(JSON.stringify(msg));
      }

      // Group message
      if (msg.type === 'group' && msg.room && rooms.has(msg.room)) {
        for (const member of rooms.get(msg.room)) {
          if (member !== ws && member.readyState === WebSocket.OPEN) {
            member.send(JSON.stringify(msg));
          }
        }
      }

      // Join a group
      if (msg.type === 'join-group') {
        if (!rooms.has(msg.room)) rooms.set(msg.room, new Set());
        rooms.get(msg.room).add(ws);
      }

    } catch (err) {
      console.error('Failed to handle message:', err);
    }
  });

  // Remove user on disconnect
  ws.on('close', () => {
    if (username) users.delete(username);
    for (const [roomName, members] of rooms.entries()) {
      members.delete(ws);
    }
    console.log(`${username || 'Unknown user'} disconnected`);
  });
});

console.log('Maysara Relay Server running on port', process.env.PORT || 8080);