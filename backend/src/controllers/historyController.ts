import { Request, Response } from 'express';
import { query } from '../config/db';

export class HistoryController {
  // Получить историю для пользователя
  static async getHistory(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.params.id || req.user!.userId;
      const result = await query(
        `SELECT th.*, u1.email as creator_email, u1.full_name as creator_name,
                u2.email as trader_email, u2.full_name as trader_name
         FROM trade_history th
         JOIN users u1 ON th.user_id = u1.id
         LEFT JOIN users u2 ON u2.id = th.user_id
         WHERE th.trade_id IN (
           SELECT id FROM trades WHERE creator_id = $1 OR trader_id = $1
         )
         ORDER BY th.created_at DESC
         LIMIT 50`,
        [userId]
      );

      res.json({ history: result.rows });
    } catch (error: any) {
      res.status(500).json({ error: 'Ошибка получения истории' });
    }
  }
}
