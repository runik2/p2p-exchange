import { query, getClient } from '../config/db';
import { User } from './User';

export interface Trade {
  id?: string;
  creator_id: string;
  trader_id?: string | null;
  trade_type: 'BUY' | 'SELL';
  from_currency: string;
  to_currency: string;
  amount: number;
  rate: number;
  status: 'ACTIVE' | 'BOOKED' | 'COMPLETED' | 'CANCELLED' | 'DISPUTED';
  booked_by?: string | null;
  booked_at?: Date | null;
  completed_at?: Date | null;
  dispute_reason?: string | null;
  created_at?: Date;
  updated_at?: Date;
  creator?: User;
  trader?: User | null;
}

export interface CreateTradeDto {
  trade_type: 'BUY' | 'SELL';
  from_currency: string;
  to_currency: string;
  amount: number;
  rate: number;
}

export interface BookTradeDto {
  trade_id: string;
  user_id: string;
}

export interface CancelTradeDto {
  trade_id: string;
  user_id: string;
}

export interface CompleteTradeDto {
  trade_id: string;
  user_id: string;
}

export interface DisputeTradeDto {
  trade_id: string;
  user_id: string;
  reason: string;
}

export class TradeModel {
  // Создание сделки (админ)
  static async create(createData: CreateTradeDto, userId: string): Promise<Trade> {
    const client = await getClient();

    try {
      await client.query('BEGIN');

      const result = await client.query(
        `INSERT INTO trades (creator_id, trade_type, from_currency, to_currency, amount, rate)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [userId, createData.trade_type, createData.from_currency, createData.to_currency,
         createData.amount, createData.rate]
      );

      const trade = result.rows[0];

      // Добавляем в историю
      await client.query(
        'INSERT INTO trade_history (trade_id, user_id, action, details) VALUES ($1, $2, $3, $4)',
        [trade.id, userId, 'TRADE_CREATED', { trade_type: createData.trade_type, amount: createData.amount }]
      );

      await client.query('COMMIT');

      return trade;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Получение всех активных сделок
  static async getAllActive(): Promise<Trade[]> {
    const result = await query(
      `SELECT t.*, u1.email as creator_email, u1.full_name as creator_name
       FROM trades t
       JOIN users u1 ON t.creator_id = u1.id
       WHERE t.status = 'ACTIVE'
       ORDER BY t.created_at DESC`
    );

    return result.rows.map(this.mapTradeFromDB);
  }

  // Получение всех сделок (для админа)
  static async getAll(): Promise<Trade[]> {
    const result = await query(
      `SELECT t.*, u1.email as creator_email, u1.full_name as creator_name,
              u2.email as trader_email, u2.full_name as trader_name
       FROM trades t
       JOIN users u1 ON t.creator_id = u1.id
       LEFT JOIN users u2 ON t.trader_id = u2.id
       ORDER BY t.created_at DESC`
    );

    return result.rows.map(this.mapTradeFromDB);
  }

  // Получение сделки по ID
  static async getById(tradeId: string): Promise<Trade | null> {
    const result = await query(
      `SELECT t.*, u1.email as creator_email, u1.full_name as creator_name,
              u2.email as trader_email, u2.full_name as trader_name
       FROM trades t
       JOIN users u1 ON t.creator_id = u1.id
       LEFT JOIN users u2 ON t.trader_id = u2.id
       WHERE t.id = $1`,
      [tradeId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapTradeFromDB(result.rows[0]);
  }

  // Бронирование сделки
  static async book(bookData: BookTradeDto): Promise<Trade> {
    const client = await getClient();

    try {
      await client.query('BEGIN');

      // Проверяем, существует ли сделка и активна ли она
      const trade = await this.getById(bookData.trade_id);

      if (!trade) {
        throw new Error('Сделка не найдена');
      }

      if (trade.status !== 'ACTIVE') {
        throw new Error('Сделка уже забронирована или завершена');
      }

      // Проверяем, не забранил ли пользователь уже эту сделку
      if (trade.booked_by === bookData.user_id) {
        throw new Error('Вы уже забронировали эту сделку');
      }

      // Проверяем, не забранил ли кто-то другую сделку
      const existingBooking = await query(
        'SELECT id FROM trades WHERE booked_by = $1 AND status = $2',
        [bookData.user_id, 'ACTIVE']
      );

      if (existingBooking.rows.length > 0) {
        throw new Error('Вы уже забронировали другую сделку. Завершите или отмените её, чтобы забронировать новую');
      }

      // Обновляем сделку
      const result = await client.query(
        `UPDATE trades
         SET trader_id = $1, booked_by = $2, booked_at = NOW(), status = 'BOOKED'
         WHERE id = $3 RETURNING *`,
        [bookData.user_id, bookData.user_id, bookData.trade_id]
      );

      const tradeData = result.rows[0];

      // Добавляем в историю
      await client.query(
        'INSERT INTO trade_history (trade_id, user_id, action, details) VALUES ($1, $2, $3, $4)',
        [tradeData.id, bookData.user_id, 'TRADE_BOOKED', { trade_id: bookData.trade_id }]
      );

      await client.query('COMMIT');

      return this.mapTradeFromDB(tradeData);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Завершение сделки
  static async complete(completeData: CompleteTradeDto): Promise<Trade> {
    const client = await getClient();

    try {
      await client.query('BEGIN');

      const trade = await this.getById(completeData.trade_id);

      if (!trade) {
        throw new Error('Сделка не найдена');
      }

      if (trade.status !== 'BOOKED') {
        throw new Error('Можно завершить только забронированную сделку');
      }

      if (trade.booked_by !== completeData.user_id) {
        throw new Error('Только тот, кто забронировал сделку, может её завершить');
      }

      // Обновляем сделку
      const result = await client.query(
        `UPDATE trades
         SET status = 'COMPLETED', completed_at = NOW()
         WHERE id = $1 RETURNING *`,
        [completeData.trade_id]
      );

      const tradeData = result.rows[0];

      // Обновляем рейтинги пользователей
      const creatorRating = await User.getRating(tradeData.creator_id);
      const traderRating = await User.getRating(tradeData.trader_id);
      await User.updateRating(tradeData.creator_id, creatorRating + 0.1);
      await User.updateRating(tradeData.trader_id, traderRating + 0.1);

      // Добавляем в историю
      await client.query(
        'INSERT INTO trade_history (trade_id, user_id, action, details) VALUES ($1, $2, $3, $4)',
        [tradeData.id, completeData.user_id, 'TRADE_COMPLETED', {}]
      );

      await client.query('COMMIT');

      return this.mapTradeFromDB(tradeData);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Отмена сделки
  static async cancel(cancelData: CancelTradeDto): Promise<Trade> {
    const client = await getClient();

    try {
      await client.query('BEGIN');

      const trade = await this.getById(cancelData.trade_id);

      if (!trade) {
        throw new Error('Сделка не найдена');
      }

      if (trade.status === 'COMPLETED' || trade.status === 'CANCELLED') {
        throw new Error('Нельзя отменить завершённую или отменённую сделку');
      }

      // Отменяет только создатель или тот, кто забронировал
      if (cancelData.user_id !== trade.creator_id && trade.booked_by !== cancelData.user_id) {
        throw new Error('Вы не можете отменить эту сделку');
      }

      // Если админ, свободная сделка или забронированную админ может отменить
      if (cancelData.user_id !== trade.creator_id) {
        const currentUser = await User.getById(cancelData.user_id);
        if (!currentUser || !currentUser.is_admin) {
          throw new Error('Вы не можете отменить эту сделку');
        }
      }

      // Освобождаем бронирование
      let result;
      if (trade.booked_by === cancelData.user_id) {
        result = await client.query(
          `UPDATE trades
           SET trader_id = NULL, booked_by = NULL, booked_at = NULL, status = 'ACTIVE'
           WHERE id = $1 RETURNING *`,
          [cancelData.trade_id]
        );
      } else {
        // Отменяет создатель
        result = await client.query(
          `UPDATE trades
           SET booked_by = NULL, booked_at = NULL, status = 'ACTIVE'
           WHERE id = $1 RETURNING *`,
          [cancelData.trade_id]
        );
      }

      const tradeData = result.rows[0];

      // Добавляем в историю
      await client.query(
        'INSERT INTO trade_history (trade_id, user_id, action, details) VALUES ($1, $2, $3, $4)',
        [tradeData.id, cancelData.user_id, 'TRADE_CANCELLED', {}]
      );

      await client.query('COMMIT');

      return this.mapTradeFromDB(tradeData);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Создание спора
  static async dispute(disputeData: DisputeTradeDto): Promise<Trade> {
    const client = await getClient();

    try {
      await client.query('BEGIN');

      const trade = await this.getById(disputeData.trade_id);

      if (!trade) {
        throw new Error('Сделка не найдена');
      }

      if (trade.status !== 'BOOKED') {
        throw new Error('Можно создать спор только для забронированных сделок');
      }

      // Отменяет только тот, кто забронировал
      if (disputeData.user_id !== trade.booked_by) {
        throw new Error('Только тот, кто забронировал сделку, может создать спор');
      }

      // Обновляем сделку
      const result = await client.query(
        `UPDATE trades
         SET status = 'DISPUTED', dispute_reason = $2
         WHERE id = $1 RETURNING *`,
        [disputeData.trade_id, disputeData.reason]
      );

      const tradeData = result.rows[0];

      // Добавляем в историю
      await client.query(
        'INSERT INTO trade_history (trade_id, user_id, action, details) VALUES ($1, $2, $3, $4)',
        [tradeData.id, disputeData.user_id, 'TRADE_DISPUTED', { reason: disputeData.reason }]
      );

      await client.query('COMMIT');

      return this.mapTradeFromDB(tradeData);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Маппинг из БД
  private static mapTradeFromDB(row: any): Trade {
    return {
      id: row.id,
      creator_id: row.creator_id,
      trader_id: row.trader_id,
      trade_type: row.trade_type,
      from_currency: row.from_currency,
      to_currency: row.to_currency,
      amount: parseFloat(row.amount),
      rate: parseFloat(row.rate),
      status: row.status,
      booked_by: row.booked_by,
      booked_at: row.booked_at ? new Date(row.booked_at) : null,
      completed_at: row.completed_at ? new Date(row.completed_at) : null,
      dispute_reason: row.dispute_reason,
      created_at: row.created_at ? new Date(row.created_at) : null,
      updated_at: row.updated_at ? new Date(row.updated_at) : null,
      creator: row.creator_email ? {
        id: row.creator_id,
        email: row.creator_email,
        full_name: row.creator_name,
        rating: parseFloat(row.rating),
        is_admin: row.is_admin
      } : undefined,
      trader: row.trader_email ? {
        id: row.trader_id,
        email: row.trader_email,
        full_name: row.trader_name,
        rating: parseFloat(row.rating),
        is_admin: row.is_admin
      } : null
    };
  }
}
