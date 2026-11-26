import { io } from 'socket.io-client';

const socketUrl = import.meta.env.VITE_SOCKET_URL || (window.location.origin.includes('5173') ? 'http://localhost:5000' : '/');

export const socket = io(socketUrl, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000
});

export function joinMatchRoom(matchCode) {
  if (matchCode) {
    socket.emit('joinMatch', { matchCode: matchCode.trim().toUpperCase() });
  }
}

export function leaveMatchRoom(matchCode) {
  if (matchCode) {
    socket.emit('leaveMatch', { matchCode: matchCode.trim().toUpperCase() });
  }
}
