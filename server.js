const WebSocket = require("ws");
const crypto = require("crypto");

const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

const users = new Map(); // username -> { passwordHash, ws }
const rooms = new Map();

function hash(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

wss.on("connection", (ws) => {
  let currentUser = null;

  ws.on("message", (data) => {
    let msg;
    try {
      msg = JSON.parse(data.toString());
    } catch {
      return;
    }

    // SIGNUP
    if (msg.type === "signup") {
      if (users.has(msg.username)) {
        ws.send(JSON.stringify({ status: "error", error: "Username taken" }));
        return;
      }

      users.set(msg.username, {
        passwordHash: hash(msg.password),
        ws
      });

      currentUser = msg.username;
      ws.send(JSON.stringify({ status: "ok" }));
      return;
    }

    // LOGIN
    if (msg.type === "login") {
      const user = users.get(msg.username);
      if (!user || user.passwordHash !== hash(msg.password)) {
        ws.send(JSON.stringify({ status: "error", error: "Invalid login" }));
        return;
      }

      user.ws = ws;
      currentUser = msg.username;
      ws.send(JSON.stringify({ status: "ok" }));
      return;
    }

    // DM
    if (msg.type === "dm" && users.has(msg.to)) {
      const peer = users.get(msg.to).ws;
      if (peer && peer.readyState === WebSocket.OPEN) {
        peer.send(JSON.stringify({
          type: "dm",
          from: currentUser,
          message: msg.message
        }));
      }
    }
  });

  ws.on("close", () => {
    if (currentUser && users.has(currentUser)) {
      users.get(currentUser).ws = null;
    }
  });
});

console.log("Maysara server running");