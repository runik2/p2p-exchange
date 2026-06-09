import { Router } from 'express';
import { MessageController } from '../controllers/messageController';
import { authenticate } from '../middleware/authMiddleware';

const router = Router();

router.get('/:id', authenticate, MessageController.getByTradeId);
router.post('/:id', authenticate, MessageController.create);
router.delete('/:id', authenticate, MessageController.delete);

export default router;
