import { Router } from 'express';
import { HistoryController } from '../controllers/historyController';
import { authenticate } from '../middleware/authMiddleware';

const router = Router();

router.get('/', authenticate, HistoryController.getHistory);

export default router;
