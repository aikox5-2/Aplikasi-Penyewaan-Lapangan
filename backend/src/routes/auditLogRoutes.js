import express from 'express';
import { getAuditLogs } from '../controllers/auditLogController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);
router.use(authorize(['admin']));

router.get('/', getAuditLogs);

export default router;
