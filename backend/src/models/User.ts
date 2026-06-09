import { query, getClient } from '../config/db';
import bcrypt from 'bcryptjs';
import { generateToken } from '../config/jwt';

export interface User {
  id?: string;
  telegram_id?: number;
  email: string;
  password: string;
  full_name?: string;
  rating?: number;
  is_admin?: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface AuthResult {
  user: User;
  token: string;
}

export class UserModel {
  // Регистрация пользователя
  static async register(userData: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<AuthResult> {
    const client = await getClient();

    try {
      await client.query('BEGIN');

      // Хешируем пароль
      const password_hash = await bcrypt.hash(userData.password, 10);

      // Проверяем, существует ли пользователь
      const existingUser = await query(
        'SELECT id FROM users WHERE email = $1',
        [userData.email]
      );

      if (existingUser.rows.length > 0) {
        throw new Error('Пользователь с таким email уже существует');
      }

      // Создаём пользователя
      const result = await client.query(
        `INSERT INTO users (email, password_hash, full_name, is_admin)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [userData.email, password_hash, userData.full_name || null, false]
      );

      const user = result.rows[0];

      // Генерируем токен
      const token = generateToken({
        userId: user.id,
        email: user.email,
        isAdmin: user.is_admin
      });

      await client.query('COMMIT');

      return { user, token };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Логин пользователя
  static async login(email: string, password: string): Promise<AuthResult> {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('Неверный email или пароль');
    }

    const user = result.rows[0];
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      throw new Error('Неверный email или пароль');
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      isAdmin: user.is_admin
    });

    return { user, token };
  }

  // Получение пользователя по ID
  static async getById(userId: string) {
    const result = await query(
      'SELECT id, email, full_name, rating, is_admin, created_at FROM users WHERE id = $1',
      [userId]
    );
    return result.rows[0] || null;
  }

  // Обновление профиля
  static async updateProfile(userId: string, data: Partial<User>): Promise<User> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.full_name !== undefined) {
      fields.push('full_name = $' + paramIndex);
      values.push(data.full_name);
      paramIndex++;
    }

    if (data.password !== undefined) {
      fields.push('password_hash = $' + paramIndex);
      values.push(await bcrypt.hash(data.password, 10));
      paramIndex++;
    }

    if (fields.length === 0) {
      return this.getById(userId)!;
    }

    values.push(userId);

    const result = await query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    return result.rows[0];
  }

  // Получение рейтинга пользователя
  static async getRating(userId: string): Promise<number> {
    const result = await query(
      'SELECT calculate_user_rating($1) as rating',
      [userId]
    );
    return parseFloat(result.rows[0].rating);
  }
}
