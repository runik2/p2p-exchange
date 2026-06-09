import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import tradesRoutes from './routes/trades';
import messagesRoutes from './routes/messages';
import historyRoutes from './routes/history';
import { query } from './config/db';

dotenv.config();

const app = express();
const PORT = process.env.BACKEND_PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'P2P Exchange API is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/trades', tradesRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/history', historyRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// Database connection check
app.get('/api/db-check', async (req, res) => {
  try {
    const result = await query('SELECT NOW() as server_time');
    res.json({
      status: 'OK',
      server_time: result.rows[0]?.server_time,
      database_connected: true
    });
  } catch (error: any) {
    res.status(500).json({
      status: 'ERROR',
      database_connected: false,
      error: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║   P2P Currency Exchange API                   ║
║   Server running on port ${PORT}                 ║
║                                               ║
║   Health check: http://localhost:${PORT}/health     ║
║   Database check: http://localhost:${PORT}/api/db-check  ║
╚════════════════════════════════════════════════╝
  `);
});
