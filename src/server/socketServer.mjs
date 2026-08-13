import http from 'node:http';
import { Server } from 'socket.io';
import { verifyRoomToken } from './roomToken.mjs';

/**
 * Standalone Socket.IO server providing realtime delivery for chat.
 *
 * It is deliberately a dumb relay: it never touches the database and never
 * decides who may read what. A client may only join a room if it presents a
 * signed room token issued by the authenticated Next.js API, and it may only
 * broadcast into rooms it has joined. Messages are persisted through the API,
 * not here, so the database stays the single source of truth.
 */

// Fail at boot rather than silently rejecting every join attempt later.
if (!process.env.SOCKET_SHARED_SECRET || process.env.SOCKET_SHARED_SECRET.length < 32) {
  console.error(
    'SOCKET_SHARED_SECRET must be set to a random string of at least 32 characters.\n' +
      'Generate one with:\n' +
      '  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"',
  );
  process.exit(1);
}

const PORT = Number(process.env.SOCKET_PORT ?? 3001);

// In production, restrict this to the app's real origin.
const ALLOWED_ORIGIN = process.env.SOCKET_ALLOWED_ORIGIN ?? 'http://localhost:3000';

const server = http.createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'ok' }));
});

const io = new Server(server, {
  cors: { origin: ALLOWED_ORIGIN, methods: ['GET', 'POST'] },
});

io.on('connection', (socket) => {
  /** Rooms this socket has proven it may access. */
  const joinedRooms = new Set();

  socket.on('join_chat', (payload, ack) => {
    const claims = verifyRoomToken(payload?.token);

    if (!claims || claims.chatId !== payload?.chatId) {
      ack?.({ ok: false, error: 'Not authorised to join this chat' });
      return;
    }

    joinedRooms.add(claims.chatId);
    socket.join(claims.chatId);
    ack?.({ ok: true });
  });

  socket.on('send_message', (message) => {
    const { chatId, body, senderId, sentAt } = message ?? {};

    // Only relay into rooms this socket has been authorised for.
    if (typeof chatId !== 'string' || !joinedRooms.has(chatId)) return;
    if (typeof body !== 'string' || body.trim().length === 0 || body.length > 4000) return;

    // Broadcast to everyone else in the room; the sender already rendered it.
    socket.to(chatId).emit('receive_message', {
      body: body.trim(),
      senderId,
      sentAt: sentAt ?? new Date().toISOString(),
    });
  });

  socket.on('leave_chat', (chatId) => {
    if (typeof chatId === 'string' && joinedRooms.delete(chatId)) socket.leave(chatId);
  });
});

server.listen(PORT, () => {
  console.log(`Socket.IO server listening on port ${PORT} (origin: ${ALLOWED_ORIGIN})`);
});

const shutdown = () => {
  console.log('Shutting down Socket.IO server...');
  io.close(() => server.close(() => process.exit(0)));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
