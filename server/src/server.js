import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import paymentRoutes from './routes/payments.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'SplitEase API' }));
app.use('/api/auth', authRoutes);
app.use('/api/payments', paymentRoutes);
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

const port = process.env.PORT || 5000;
connectDB().then(() => app.listen(port, () => console.log(`SplitEase API listening on ${port}`))).catch((error) => {
  console.error('Backend startup failed:', error.message);
  process.exit(1);
});