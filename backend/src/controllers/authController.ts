import { Request, Response } from 'express';
import { UserModel } from '../models/User';

export class AuthController {
  // Регистрация
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, full_name } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: 'Email и пароль обязательны' });
        return;
      }

      const result = await UserModel.register({ email, password, full_name });
      res.status(201).json({
        user: result.user,
        token: result.token,
        message: 'Регистрация успешна'
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка регистрации' });
    }
  }

  // Логин
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: 'Email и пароль обязательны' });
        return;
      }

      const result = await UserModel.login(email, password);
      res.json({
        user: result.user,
        token: result.token,
        message: 'Вход успешен'
      });
    } catch (error: any) {
      res.status(401).json({ error: error.message || 'Ошибка входа' });
    }
  }

  // Получить текущего пользователя
  static async getCurrentUser(req: Request, res: Response): Promise<void> {
    try {
      const user = await UserModel.getById(req.user!.userId);

      if (!user) {
        res.status(404).json({ error: 'Пользователь не найден' });
        return;
      }

      res.json({ user });
    } catch (error: any) {
      res.status(500).json({ error: 'Ошибка при получении пользователя' });
    }
  }

  // Обновить профиль
  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;
      const updates = req.body;

      const user = await UserModel.updateProfile(userId, updates);
      res.json({ user, message: 'Профиль обновлён' });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Ошибка обновления профиля' });
    }
  }

  // Получить рейтинг
  static async getRating(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.params.id || req.user!.userId;
      const rating = await UserModel.getRating(userId);
      res.json({ rating, userId });
    } catch (error: any) {
      res.status(500).json({ error: 'Ошибка при получении рейтинга' });
    }
  }
}
