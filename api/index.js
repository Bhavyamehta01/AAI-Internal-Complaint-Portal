// api/index.js – Vercel serverless entry point
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import dashboardRouter from '../backend/routes/dashboard.js';
import authMiddleware from '../backend/middleware/auth.js';

dotenv.config();

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// Example auth middleware (you already have it in backend/middleware/auth.js)
app.use('/api/auth', authMiddleware);

// Attach your existing routes under /api/dashboard, etc.
app.use('/api/dashboard', dashboardRouter);

// Export the handler for Vercel
export default (req, res) => {
  // Vercel gives raw Node req/res; Express can handle them directly
  app(req, res);
};
