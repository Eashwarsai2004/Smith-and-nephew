import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import salesRoutes from './routes/salesRoutes';
import uploadRoutes from './routes/uploadRoutes';
import { initSqliteSchema, isSqlite } from './config/db';

// Load env configurations
dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // Allow frontend development server
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routing Mounts
app.use('/api/auth', authRoutes);
app.use('/api/analytics', salesRoutes);
app.use('/api/upload', uploadRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// Database schema auto-creation for sqlite dev mode
async function startServer() {
  try {
    if (isSqlite()) {
      await initSqliteSchema();
    }
    
    app.listen(port, () => {
      console.log(`[Server]: Analytics Backend running at http://localhost:${port}`);
    });
  } catch (err: any) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
