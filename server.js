// server.js (relay, never sees decrypted messages)
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

const rooms = new Map(); // roomName -> set of clients
const users = new Map(); // username -> ws

wss.on('connection', (ws) => {
  let username = null;

  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());

    if (msg.type === 'register') {
      username = msg.username;
      users.set(username, ws);
      console.log(`${username} connected`);
      return;
    }

    if (msg.type === 'dm' && msg.to && users.has(msg.to)) {
      const peer = users.get(msg.to);
      if (peer.readyState === WebSocket.OPEN) {
        peer.send(JSON.stringify(msg));
      }
    }

    if (msg.type === 'group' && msg.room && rooms.has(msg.room)) {
      for (const member of rooms.get(msg.room)) {
        if (member !== ws && member.readyState === WebSocket.OPEN) {
          member.send(JSON.stringify(msg));
        }
      }
    }

    if (msg.type === 'join-group') {
      if (!rooms.has(msg.room)) rooms.set(msg.room, new Set());
      rooms.get(msg.room).add(ws);
    }
  });

  ws.on('close', () => {
    if (username) users.delete(username);
    for (const [roomName, members] of rooms.entries()) {
      members.delete(ws);
    }
  });
});

console.log('Maysara Relay Server running...');