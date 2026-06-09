const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
require('dotenv').config();

// Инициализация бота
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('TELEGRAM_BOT_TOKEN не задан в .env файле');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

// API клиент
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Хранилище сессий пользователей
const sessions = new Map();

// Главный клавиатура
const mainKeyboard = {
  reply_markup: {
    resize_keyboard: true,
    keyboard: [
      [{ text: '📊 Мои сделки' }],
      [{ text: '➕ Новая сделка' }],
      [{ text: '💬 Мои чаты' }],
      [{ text: '👤 Профиль' }],
      [{ text: '⚙️ Настройки' }],
    ],
  },
};

// Клавиатура создания сделки
const createTradeKeyboard = {
  reply_markup: {
    resize_keyboard: true,
    keyboard: [
      [
        { text: '💵 Покупка', callback_data: 'create_buy' },
        { text: '💰 Продажа', callback_data: 'create_sell' },
      ],
      [
        { text: 'Пользователи', callback_data: 'start_users' },
        { text: 'Назад', callback_data: 'start_main' },
      ],
    ],
  },
};

// Обновление сессии
function updateSession(userId, data) {
  sessions.set(userId, {
    ...sessions.get(userId),
    ...data,
    updatedAt: Date.now(),
  });
}

// Получение сессии
function getSession(userId) {
  return sessions.get(userId) || {};
}

// API запросы
async function apiCall(endpoint, method = 'GET', data = null) {
  try {
    const config = {
      method,
      url: `${API_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (method === 'POST' && data) {
      config.data = data;
    }

    const response = await axios(config);
    return response.data;
  } catch (error) {
    console.error('API Error:', error.response?.data || error.message);
    throw error;
  }
}

// Проверка авторизации
async function checkAuth(userId) {
  const user = await apiCall(`/auth/me`);
  return { authenticated: !!user.user, user: user.user };
}

// ========== КОМАНДЫ ==========

// /start
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;

  try {
    const { authenticated, user } = await checkAuth(userId);

    if (!authenticated) {
      await bot.sendMessage(
        chatId,
        '👋 Добро пожаловать в P2P Exchange Bot!\n\n' +
          'Для начала работы пройдите регистрацию:\n\n' +
          '📝 Команда: /register',
        { reply_markup: { force_reply: true } }
      );
      updateSession(userId, { waitingForRegister: true });
      return;
    }

    const message = `👋 Привет, ${user.full_name || user.email}!\n\n` +
      `📊 *Мои сделки*\n💰 *Создать сделку*\n💬 *Мои чаты*\n👤 *Профиль*\n⚙️ *Настройки*`;

    await bot.sendMessage(chatId, message, {
      parse_mode: 'Markdown',
      reply_markup: mainKeyboard,
    });
  } catch (error) {
    console.error('Start command error:', error);
  }
});

// /register
bot.onText(/\/register/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;

  try {
    await bot.sendMessage(
      chatId,
      '📝 Регистрация\n\n' +
        'Введите ваш email:',
      { reply_markup: { force_reply: true } }
    );
    updateSession(userId, { step: 'email' });
  } catch (error) {
    console.error('Register command error:', error);
  }
});

// /mytrades
bot.onText(/\/mytrades/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;

  try {
    const { authenticated } = await checkAuth(userId);
    if (!authenticated) {
      await bot.sendMessage(chatId, '❌ Сначала выполните /register');
      return;
    }

    await bot.sendMessage(chatId, '📋 Загрузка ваших сделок...', { reply_to_message_id: msg.message_id });
    const data = await apiCall('/trades');

    if (data.trades.length === 0) {
      await bot.sendMessage(chatId, '📭 У вас пока нет сделок');
    } else {
      for (const trade of data.trades) {
        const statusText = trade.status === 'ACTIVE' ? '✓ Свободно' : trade.status === 'BOOKED' ? '⏳ Забронировано' : '✅ Выполнено';
        await bot.sendMessage(chatId, `*${trade.trade_type} ${trade.amount.toFixed(2)} ${trade.from_currency}* @ ${trade.rate} ${trade.to_currency}/${trade.from_currency}\n\n${statusText}`, {
          parse_mode: 'Markdown',
        });
      }
    }
  } catch (error) {
    console.error('MyTrades error:', error);
  }
});

// ========== REPLIES (обработка ответов) ==========

bot.on('reply', async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const text = msg.text || '';
  const replyToMessageId = msg.reply_to_message?.message_id;

  try {
    const { authenticated, user } = await checkAuth(userId);

    // Регистрация
    if (user) {
      // Email
      if (sessions.get(userId)?.step === 'email') {
        if (!text.includes('@')) {
          await bot.sendMessage(chatId, '❌ Неверный формат email\n\nПопробуйте снова:', { reply_to_message_id });
          return;
        }

        updateSession(userId, { email: text, step: 'password' });
        await bot.sendMessage(chatId, '📝 Пароль:', { reply_to_message_id, force_reply: true });
      }
      // Пароль
      else if (sessions.get(userId)?.step === 'password') {
        if (text.length < 6) {
          await bot.sendMessage(chatId, '❌ Пароль должен быть минимум 6 символов\n\nПопробуйте снова:', { reply_to_message_id });
          return;
        }

        try {
          await apiCall('/auth/register', 'POST', {
            email: sessions.get(userId).email,
            password: text,
          });

          await bot.sendMessage(chatId, '✅ Регистрация успешна!\n\n' +
            `👋 Привет, ${sessions.get(userId).email}!\n\n` +
            'Зайдите в бота и используйте меню для управления сделками.', {
            reply_to_message_id,
            reply_markup: mainKeyboard,
          });

          sessions.delete(userId);
        } catch (error) {
          await bot.sendMessage(chatId, '❌ Ошибка регистрации\n\nПопробуйте снова:', { reply_to_message_id });
        }
      }
    }
  } catch (error) {
    console.error('Reply handler error:', error);
  }
});

// ========== CALLBACK DATA ==========

bot.on('callback_query', async (query) => {
  const chatId = query.message?.chat.id;
  const userId = query.from.id;
  const data = query.data;

  try {
    switch (data) {
      case 'start_main':
        await bot.sendMessage(chatId, '👋 Главное меню', { reply_markup: mainKeyboard });
        break;

      case 'create_buy':
      case 'create_sell':
        updateSession(userId, {
          createTradeType: data,
          step: 'from_currency',
        });
        await bot.sendMessage(chatId, '💵 Введите валюту для обмена:', {
          reply_to_message_id: query.message?.message_id,
          reply_markup: { force_reply: true },
        });
        break;

      case 'start_users':
        const trades = await apiCall('/trades/active');
        if (trades.trades.length === 0) {
          await bot.sendMessage(chatId, '📭 Нет активных сделок');
          await bot.sendMessage(chatId, 'Используйте /start для получения меню', { reply_markup: mainKeyboard });
          return;
        }

        let message = '👥 Активные сделки:\n\n';
        for (const trade of trades.trades.slice(0, 5)) {
          message += `*${trade.trade_type} ${trade.amount.toFixed(2)} ${trade.from_currency}* @ ${trade.rate} ${trade.to_currency}/${trade.from_currency}\n`;
          message += `👤 ${trade.creator?.full_name || trade.creator?.email} ⭐ ${trade.creator?.rating?.toFixed(1)}\n\n`;
        }
        message += 'Нажмите на сделку для брони';

        await bot.sendMessage(chatId, message, {
          parse_mode: 'Markdown',
        });
        break;

      default:
        await bot.answerCallbackQuery(query.id);
    }
  } catch (error) {
    console.error('Callback query error:', error);
    await bot.answerCallbackQuery(query.id, { text: '❌ Ошибка', show_alert: true });
  }
});

// ========== ОШИБКИ ==========

bot.on('polling_error', (error) => {
  console.error('Polling error:', error);
});

console.log('🤖 Telegram бот запущен!');
console.log('🆔 Bot Token:', token.substring(0, 8) + '...');
console.log('📱 API URL:', API_URL);
