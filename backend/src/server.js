import app from './app.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { testConnection } from './config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  const isDbConnected = await testConnection();
  if (!isDbConnected) {
    console.error('[FATAL] Gagal terhubung ke basis data MySQL (lapangankita). Pastikan XAMPP MySQL aktif di port 3306.');
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`URL: http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n[PORT ERROR] Port ${PORT} sedang digunakan oleh proses lain.`);
    } else {
      console.error('[Server Error]', err);
    }
    process.exit(1);
  });
};

startServer();
