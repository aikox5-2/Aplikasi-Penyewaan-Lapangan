import express from 'express';
import { register, login, getMe, logout, updateProfile } from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { uploadProfileImage } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, uploadProfileImage.single('foto'), updateProfile);
router.post('/logout', authenticate, logout);

export default router;
