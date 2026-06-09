import { Request, Response } from 'express';
import { TradeModel } from '../models/Trade';
import { Trade, CreateTradeDto, BookTradeDto, CancelTradeDto, CompleteTradeDto, DisputeTradeDto } from '../models/Trade';
import { verifyToken } from '../config/jwt';

export class TradeController {
  // Создать сделку (только для админов)
  static async create(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));

      if (!user.isAdmin) {
        res.status(403).json({ error: 'Требуется права администратора' });
        return;
      }

      const createData: CreateTradeDto = req.body;

      // Валидация
      if (!createData.trade_type || !createData.from_currency || !createData.to_currency || !createData.amount || !createData.rate) {
        res.status(400).json({ error: 'Не все поля заполнены' });
        return;
      }

      if (createData.trade_type !== 'BUY' && createData.trade_type !== 'SELL') {
        res.status(400).json({ error: 'Недопустимый тип сделки. BUY или SELL' });
        return;
      }

      if (createData.amount <= 0 || createData.rate <= 0) {
        res.status(400).json({ error: 'Сумма и курс должны быть положительными' });
        return;
      }

      const trade = await TradeModel.create(createData, user.userId);
      res.status(201).json({ trade, message: 'Сделка создана успешно' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка создания сделки' });
    }
  }

  // Получить все активные сделки
  static async getAllActive(req: Request, res: Response): Promise<void> {
    try {
      const trades = await TradeModel.getAllActive();
      res.json({ trades });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Ошибка получения сделок' });
    }
  }

  // Получить все сделки (для админа)
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));
      const trades = await TradeModel.getAll();

      // Если обычный пользователь - показываем только свои сделки
      if (!user.isAdmin) {
        const myTrades = trades.filter(t =>
          t.creator_id === user.userId || t.trader_id === user.userId
        );
        res.json({ trades: myTrades });
      } else {
        res.json({ trades });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Ошибка получения сделок' });
    }
  }

  // Получить сделку по ID
  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const tradeId = req.params.id;
      const trade = await TradeModel.getById(tradeId);

      if (!trade) {
        res.status(404).json({ error: 'Сделка не найдена' });
        return;
      }

      res.json({ trade });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Ошибка получения сделки' });
    }
  }

  // Забронировать сделку
  static async book(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));
      const bookData: BookTradeDto = {
        trade_id: req.params.id,
        user_id: user.userId
      };

      const trade = await TradeModel.book(bookData);
      res.json({ trade, message: 'Сделка забронирована успешно' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка бронирования' });
    }
  }

  // Завершить сделку
  static async complete(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));
      const completeData: CompleteTradeDto = {
        trade_id: req.params.id,
        user_id: user.userId
      };

      const trade = await TradeModel.complete(completeData);
      res.json({ trade, message: 'Сделка завершена успешно' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка завершения сделки' });
    }
  }

  // Отменить сделку
  static async cancel(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));
      const cancelData: CancelTradeDto = {
        trade_id: req.params.id,
        user_id: user.userId
      };

      const trade = await TradeModel.cancel(cancelData);
      res.json({ trade, message: 'Сделка отменена' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка отмены сделки' });
    }
  }

  // Создать спор
  static async dispute(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));
      const disputeData: DisputeTradeDto = {
        trade_id: req.params.id,
        user_id: user.userId,
        reason: req.body.reason
      };

      if (!disputeData.reason) {
        res.status(400).json({ error: 'Причина спора обязательна' });
        return;
      }

      const trade = await TradeModel.dispute(disputeData);
      res.json({ trade, message: 'Спор создан' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка создания спора' });
    }
  }

  // Обновить статус сделки (админ)
  static async updateStatus(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));

      if (!user.isAdmin) {
        res.status(403).json({ error: 'Требуется права администратора' });
        return;
      }

      const { status, dispute_reason } = req.body;
      const tradeId = req.params.id;

      // Обновляем только статус
      const result = await TradeModel.updateStatus(tradeId, status);

      res.json({ trade: result, message: 'Статус обновлён' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка обновления статуса' });
    }
  }
}
