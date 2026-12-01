import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js';
import jenisLapanganRoutes from './routes/jenisLapanganRoutes.js';
import lapanganRoutes from './routes/lapanganRoutes.js';
import tarifRoutes from './routes/tarifRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import laporanRoutes from './routes/laporanRoutes.js';
import auditLogRoutes from './routes/auditLogRoutes.js';
import userRoutes from './routes/userRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import voucherRoutes from './routes/voucherRoutes.js';

import { notFoundHandler, globalErrorHandler } from './middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Static uploads directory
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'LapanganKita – Sistem Informasi Penyewaan Lapangan API',
    timestamp: new Date().toISOString()
  });
});

// REST API Endpoints
app.use('/api/auth', authRoutes);
app.use('/api/jenis-lapangan', jenisLapanganRoutes);
app.use('/api/lapangan', lapanganRoutes);
app.use('/api/tarif', tarifRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/audit-log', auditLogRoutes);
app.use('/api/users', userRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/voucher', voucherRoutes);

// Error handling
app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
