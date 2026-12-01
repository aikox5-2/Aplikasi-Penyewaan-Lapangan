import express from 'express';
import { getCategories, getCategoryById, createCategory, updateCategory, deleteCategory } from '../controllers/categoryController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.post('/', authorize(['admin', 'bendahara']), createCategory);
router.put('/:id', authorize(['admin', 'bendahara']), updateCategory);
router.delete('/:id', authorize(['admin']), deleteCategory);

export default router;
