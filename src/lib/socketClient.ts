'use client';

import { io, type Socket } from 'socket.io-client';

/**
 * Lazily-created browser Socket.IO client.
 *
 * The previous implementation imported Node's `os` module to guess the host's
 * Wi-Fi address, which cannot run in a browser bundle. The server URL is now
 * plain configuration.
 */

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3001', {
      autoConnect: true,
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
}
