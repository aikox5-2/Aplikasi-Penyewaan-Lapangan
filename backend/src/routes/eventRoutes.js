import express from 'express';
import { getEvents, getEventById, createEvent, updateEvent, deleteEvent } from '../controllers/eventController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getEvents);
router.get('/:id', getEventById);
router.post('/', authorize(['admin', 'bendahara']), createEvent);
router.put('/:id', authorize(['admin', 'bendahara']), updateEvent);
router.delete('/:id', authorize(['admin']), deleteEvent);

export default router;
