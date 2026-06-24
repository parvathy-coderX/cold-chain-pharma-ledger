// Exports createWebSocketServer(server) and broadcast(wss, data) — depends on the 'ws' npm package only.

const { WebSocketServer, OPEN } = require('ws');

/**
 * Attaches a ws WebSocketServer to an existing Node.js HTTP server instance.
 * The team lead calls this from server.js, passing the Express http server.
 *
 * @param {http.Server} server - The HTTP server to attach the WebSocket server to.
 * @returns {WebSocketServer} wss - The live WebSocket server instance.
 */
function createWebSocketServer(server) {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws, req) => {
    const clientIp = req.socket.remoteAddress;
    console.log(`[WS] Client connected: ${clientIp}`);

    ws.on('close', () => {
      console.log(`[WS] Client disconnected: ${clientIp}`);
    });

    ws.on('error', (err) => {
      console.error(`[WS] Client error (${clientIp}):`, err.message);
    });
  });

  wss.on('error', (err) => {
    console.error('[WS] WebSocketServer error:', err.message);
  });

  console.log('[WS] WebSocket server attached to HTTP server.');
  return wss;
}

/**
 * JSON-stringifies data and sends it to every currently open WebSocket client.
 *
 * @param {WebSocketServer} wss - The WebSocket server instance returned by createWebSocketServer.
 * @param {object} data - The payload object to broadcast (will be JSON.stringify'd).
 */
function broadcast(wss, data) {
  const payload = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === OPEN) {
      client.send(payload, (err) => {
        if (err) {
          console.error('[WS] Broadcast send error:', err.message);
        }
      });
    }
  });
}

module.exports = { createWebSocketServer, broadcast };
