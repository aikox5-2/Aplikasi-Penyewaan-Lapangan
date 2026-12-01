import express from 'express';
import { getUsers, getUserById, createUser, updateUser, deleteUser } from '../controllers/userController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

// Petugas boleh melihat daftar penyewa untuk keperluan booking atas nama
router.get('/', authorize(['admin', 'petugas']), getUsers);
router.get('/:id', authorize(['admin']), getUserById);
router.post('/', authorize(['admin']), createUser);
router.put('/:id', authorize(['admin']), updateUser);
router.delete('/:id', authorize(['admin']), deleteUser);

export default router;
