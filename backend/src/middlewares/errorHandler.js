import { ZodError } from 'zod';
import { errorResponse } from '../utils/response.js';

export const notFoundHandler = (req, res, next) => {
  return errorResponse(res, `Endpoint ${req.originalUrl} tidak ditemukan`, 404);
};

export const globalErrorHandler = (err, req, res, next) => {
  console.error('[Error Details]:', err?.message || err);

  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map(e => ({
      field: e.path.join('.'),
      message: e.message
    }));
    const firstMessage = err.errors[0]?.message || 'Validasi data gagal';
    return errorResponse(res, firstMessage, 422, formattedErrors);
  }

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return errorResponse(res, 'Ukuran file terlalu besar. Maksimal 5 MB.', 400);
    }
    return errorResponse(res, `Upload error: ${err.message}`, 400);
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return errorResponse(res, 'Data duplikat telah ada di database.', 409);
  }

  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return errorResponse(res, 'Data ini tidak dapat dihapus karena masih digunakan oleh relasi data lain.', 409);
  }

  const message = process.env.NODE_ENV === 'production' 
    ? 'Terjadi kesalahan internal pada server' 
    : (err.message || 'Internal Server Error');

  return errorResponse(res, message, err.statusCode || 500);
};
