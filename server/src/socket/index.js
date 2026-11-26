// Scoreify 2.0 Real-Time Socket.IO Room Management

export function setupSocket(io) {
  io.on('connection', (socket) => {
    console.log(`⚡ Client connected: ${socket.id}`);

    // Join match room: match:SC7K2P
    socket.on('joinMatch', ({ matchCode }) => {
      if (matchCode) {
        const room = `match:${matchCode.trim().toUpperCase()}`;
        socket.join(room);
        console.log(`📢 Socket ${socket.id} joined room ${room}`);
        socket.emit('joinedRoom', { room, matchCode });
      }
    });

    // Leave match room
    socket.on('leaveMatch', ({ matchCode }) => {
      if (matchCode) {
        const room = `match:${matchCode.trim().toUpperCase()}`;
        socket.leave(room);
        console.log(`👋 Socket ${socket.id} left room ${room}`);
      }
    });

    // Spectator live chat / cheer message
    socket.on('sendCheer', ({ matchCode, user, message }) => {
      if (matchCode && message) {
        const room = `match:${matchCode.trim().toUpperCase()}`;
        io.to(room).emit('newCheer', {
          id: Date.now().toString(),
          user: user || 'Cricket Fan',
          message,
          timestamp: new Date()
        });
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });
}
