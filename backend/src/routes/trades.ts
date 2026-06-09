import { Router } from 'express';
import { TradeController } from '../controllers/tradeController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';

const router = Router();

// Все маршруты требуют авторизации
router.get('/', authenticate, TradeController.getAll);
router.get('/active', TradeController.getAllActive);
router.get('/:id', authenticate, TradeController.getById);

// Только для админов
router.post('/', authenticate, requireAdmin, TradeController.create);

// Для всех авторизованных пользователей
router.post('/:id/book', authenticate, TradeController.book);
router.post('/:id/complete', authenticate, TradeController.complete);
router.post('/:id/cancel', authenticate, TradeController.cancel);
router.post('/:id/dispute', authenticate, TradeController.dispute);

// Админ - управление статусом
router.patch('/:id', authenticate, requireAdmin, TradeController.updateStatus);

export default router;
