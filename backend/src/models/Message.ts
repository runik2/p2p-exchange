import { query, getClient } from '../config/db';
import { User } from './User';

export interface Message {
  id?: string;
  trade_id: string;
  sender_id: string;
  message_text: string;
  read_at?: Date | null;
  created_at?: Date;
  sender?: User;
}

export interface CreateMessageDto {
  trade_id: string;
  sender_id: string;
  message_text: string;
}

export class MessageModel {
  // Создание сообщения
  static async create(createData: CreateMessageDto): Promise<Message> {
    const result = await query(
      `INSERT INTO messages (trade_id, sender_id, message_text)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [createData.trade_id, createData.sender_id, createData.message_text]
    );

    return this.mapMessageFromDB(result.rows[0]);
  }

  // Получение сообщений по сделке
  static async getByTradeId(tradeId: string): Promise<Message[]> {
    const result = await query(
      `SELECT m.*, u.email as sender_email, u.full_name as sender_name
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.trade_id = $1
       ORDER BY m.created_at ASC`,
      [tradeId]
    );

    return result.rows.map(this.mapMessageFromDB);
  }

  // Маркер прочитанного (всех сообщений сделки)
  static async markAsRead(tradeId: string, userId: string): Promise<void> {
    await query(
      `UPDATE messages
       SET read_at = NOW()
       WHERE trade_id = $1 AND sender_id != $2`,
      [tradeId, userId]
    );
  }

  // Маркер прочитанного конкретного сообщения
  static async markSingleAsRead(messageId: string, userId: string): Promise<void> {
    const result = await query(
      `UPDATE messages
       SET read_at = NOW()
       WHERE id = $1 AND sender_id = $2 AND read_at IS NULL`,
      [messageId, userId]
    );
  }

  // Удаление сообщения
  static async delete(messageId: string, userId: string): Promise<void> {
    const result = await query(
      `SELECT * FROM messages WHERE id = $1 AND sender_id = $2`,
      [messageId, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('Сообщение не найдено или у вас нет прав для удаления');
    }

    await query('DELETE FROM messages WHERE id = $1', [messageId]);
  }

  // Маппинг из БД
  private static mapMessageFromDB(row: any): Message {
    return {
      id: row.id,
      trade_id: row.trade_id,
      sender_id: row.sender_id,
      message_text: row.message_text,
      read_at: row.read_at ? new Date(row.read_at) : null,
      created_at: row.created_at ? new Date(row.created_at) : null,
      sender: {
        id: row.sender_id,
        email: row.sender_email,
        full_name: row.sender_name
      }
    };
  }
}
