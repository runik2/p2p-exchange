import { Request, Response } from 'express';
import { MessageModel } from '../models/Message';
import { verifyToken } from '../config/jwt';

export class MessageController {
  // Получить сообщения по сделке
  static async getByTradeId(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));
      const tradeId = req.params.id;

      // Проверяем, что пользователь имеет доступ к сделке
      const messages = await MessageModel.getByTradeId(tradeId);

      // Отмечаем все сообщения как прочитанные
      await MessageModel.markAsRead(tradeId, user.userId);

      res.json({ messages });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Ошибка получения сообщений' });
    }
  }

  // Создать сообщение
  static async create(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));
      const { message_text } = req.body;

      if (!message_text) {
        res.status(400).json({ error: 'Сообщение не может быть пустым' });
        return;
      }

      const message = await MessageModel.create({
        trade_id: req.params.id,
        sender_id: user.userId,
        message_text
      });

      res.status(201).json({ message });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка создания сообщения' });
    }
  }

  // Удалить сообщение
  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const user = verifyToken(req.headers.authorization?.replace('Bearer ', ''));
      const messageId = req.params.id;

      await MessageModel.delete(messageId, user.userId);

      res.json({ message: 'Сообщение удалено' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка удаления сообщения' });
    }
  }
}
