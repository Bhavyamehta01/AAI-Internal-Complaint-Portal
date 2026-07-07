// api/index.js – Vercel serverless entry point
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRouter from '../backend/routes/auth.js';
import complaintsRouter from '../backend/routes/complaints.js';
import dashboardRouter from '../backend/routes/dashboard.js';

dotenv.config();

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// Attach routes
app.use('/api/auth', authRouter);
app.use('/api/complaints', complaintsRouter);
app.use('/api/dashboard', dashboardRouter);

// Export the handler for Vercel
export default (req, res) => {
  // Vercel gives raw Node req/res; Express can handle them directly
  app(req, res);
};
