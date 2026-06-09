# P2P Currency Exchange Platform

Полнофункциональная платформа для обмена валют между пользователями с P2P-моделью.

## 🎨 Дизайн-особенности

- **Уникальный современный UI** с использованием интеллектуального Frontend Design
- Анимированные переходы и микро-интеракты
- Адаптивный дизайн для всех устройств
- Чёткая визуальная иерархия
- Тёмная и светлая темы

## 🏗️ Архитектура

```
p2p-exchange/
├── backend/                 # Node.js backend
│   ├── src/
│   │   ├── models/         # PostgreSQL модели
│   │   ├── routes/         # API маршруты
│   │   ├── services/       # бизнес-логика
│   │   ├── controllers/    # контроллеры
│   │   └── middleware/     # middleware
│   ├── tests/              # тесты
│   └── package.json
├── frontend/                # React frontend
│   ├── src/
│   │   ├── components/     # React компоненты
│   │   ├── pages/          # страницы
│   │   ├── services/       # API клиент
│   │   ├── styles/         # CSS/SCSS
│   │   └── App.tsx
│   └── package.json
├── tg-bot/                  # Telegram бот
│   ├── src/
│   │   ├── handlers/       # обработчики
│   │   ├── keyboards/      # клавиатуры
│   │   └── bot.js
│   └── package.json
├── database/
│   └── schema.sql          # База данных
└── docker-compose.yml       # Docker конфигурация
```

## 🚀 Возможности

### Frontend (React)
- ✅ Авторизация и регистрация
- ✅ Лента сделок (создаёт админ)
- ✅ Детали сделки с чатом
- ✅ Прогресс-бары для бронирования
- ✅ Профиль пользователя с рейтингом
- ✅ История операций
- ✅ Тёмная/светлая тема

### Backend (Node.js + Express)
- ✅ REST API с PostgreSQL
- ✅ Валидация данных
- ✅ Аутентификация JWT
- ✅ Middleware для защиты
- ✅ Ошибки обработки

### Telegram Bot
- ✅ Приём сообщений по сделке
- ✅ Друзья кнопки для брони
- ✅ Уведомления о статусах
- ✅ Панель админа

### PostgreSQL
- ✅ Таблицы пользователей
- ✅ Сделки с валютами
- ✅ Чат сообщения
- ✅ История и рейтинги

## 📦 Установка

### Клонирование и настройка

```bash
# 1. Установить зависимости
cd p2p-exchange

# 2. Настроить окружение
cp .env.example .env
# Отредактируйте .env файл

# 3. Запустить базу данных (Docker)
docker-compose up -d

# 4. Заполнить БД схемой
psql -h localhost -U postgres -d p2p -f database/schema.sql

# 5. Установить backend зависимости
cd backend && npm install && cd ..

# 6. Установить frontend зависимости
cd frontend && npm install && cd ..

# 7. Запустить development серверы
# Backend: cd backend && npm run dev
# Frontend: cd frontend && npm run dev
# Bot: cd tg-bot && node src/bot.js
```

## 🧪 Тестирование

Администратор:
```
Email: admin@p2p.local
Password: admin123
```

Обычный пользователь:
```
Email: user@p2p.local
Password: user123
```

## 🎯 Разработка

**Роли в этом проекте**:
- 🎨 **Дизайнер** — создает уникальный интерфейс
- 💻 **Программист** — пишет весь стек
- 👤 **Пользователь** — тестирует и находит проблемы

**Принцип**: Если что-то не работает → я не просто исправляю, а ищу лучшее решение!

---

**Стек**:
- Frontend: React + TypeScript + Tailwind CSS
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL
- Bot: Telegram Bot API
- Версионирование: Git

**Начало разработки**: 2026-06-09
