import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import tournamentRoutes from './routes/tournamentRoutes.js';
import teamPlayerRoutes from './routes/teamPlayerRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import { setupSocket } from './socket/index.js';
import { setSocketInstance } from './controllers/matchController.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Configure Socket.IO
setupSocket(io);
setSocketInstance(io);

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/tournaments', tournamentRoutes);
app.use('/api', teamPlayerRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/export', exportRoutes);

// Root Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    app: 'SCOREIFY 2.0 Backend & Real-time Engine',
    timestamp: new Date()
  });
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`🏏 SCOREIFY 2.0 Server running on port ${PORT}`);
  });
}

export { app, server, io };
export default server;
