# 🚀 Быстрый старт P2P Exchange

## 📋 Предварительные требования

- ✅ Node.js 18+
- ✅ Docker & Docker Compose (для базы данных)
- ✅ PostgreSQL 15+ (если не используем Docker)
- ✅ npm или yarn

## 🏃‍♂️ Шаг 1: Запуск через Docker (рекомендуется)

```bash
# 1. Клонировать или перейти в директорию
cd p2p-exchange

# 2. Настроить окружение
cp .env.example .env

# 3. Установить зависимости для backend
cd backend
npm install
cd ..

# 4. Установить зависимости для frontend
cd frontend
npm install
cd ..

# 5. Запустить всё вместе через Docker
docker-compose up -d

# 6. Создать пользователей в базе данных
cd database
psql -h localhost -U postgres -d p2p -f schema.sql
# Или запустить скрипт инициализации:
cd ../scripts
npm install
npx ts-node init-db.ts
```

## 🌐 Доступ к сервисам

После запуска:

- 📊 **Frontend**: http://localhost:3000
- 🔌 **Backend API**: http://localhost:5000
- 📈 **Health check**: http://localhost:5000/health
- 🗄️ **Database check**: http://localhost:5000/api/db-check

## 👤 Тестовые учетные записи

### Admin (администратор)
```
Email: admin@p2p.local
Password: admin123
```

### User (обычный пользователь)
```
Email: user@p2p.local
Password: user123
```

## 📱 Запуск Telegram бота

```bash
cd tg-bot

# 1. Настроить .env файл
cp .env.example .env
# Добавьте свой токен от @BotFather

# 2. Установить зависимости
npm install

# 3. Запустить бота
npm start
```

## 🎯 Как использовать систему

### Веб-панель:

1. **Регистрация**
   - Откройте http://localhost:3000
   - Нажмите "Регистрация"
   - Введите email и пароль
   - Авторизуйтесь

2. **Создание сделок (Admin)**
   - Зайдите под admin аккаунтом
   - Введите детали сделки
   - Тип: BUY (покупка) или SELL (продажа)
   - Валюты, сумма, курс
   - Создайте сделку

3. **Бронирование сделок (User)**
   - Зайдите под user аккаунтом
   - Просмотрите список активных сделок
   - Нажмите на карточку сделки
   - Зарегистрируйтесь или войдите
   - Бронируйте сделку

4. **Управление сделкой**
   - Просматривайте детали в модальном окне
   - Общайтесь через чат
   - Завершайте сделку после подтверждения

### Telegram бот:
```
/start - Главное меню
/register - Регистрация
/mytrades - Мои сделки
```

## 🔍 Полезные команды API

```bash
# Health check
curl http://localhost:5000/health

# Создать сделку (админ)
curl -X POST http://localhost:5000/api/trades \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"trade_type":"BUY","from_currency":"USD","to_currency":"RUB","amount":1000,"rate":92.5}'

# Получить активные сделки
curl http://localhost:5000/api/trades/active \
  -H "Authorization: Bearer YOUR_TOKEN"

# Бронировать сделку
curl -X POST http://localhost:5000/api/trades/{trade_id}/book \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 🛑 Остановка

```bash
# Остановить все сервисы
docker-compose down

# Остановить только бота
# Ctrl+C в терминале с ботом
```

## 📚 Структура проекта

```
p2p-exchange/
├── backend/          # Node.js + Express API
│   ├── src/
│   │   ├── controllers/   # Контроллеры
│   │   ├── models/       # Модели данных
│   │   ├── routes/       # Маршруты
│   │   └── config/       # Конфигурация
│   └── package.json
├── frontend/         # Next.js + React
│   ├── src/
│   │   ├── app/         # Next.js pages
│   │   ├── components/  # React компоненты
│   │   └── lib/         # Вспомогательные функции
│   └── package.json
├── tg-bot/           # Telegram bot
│   ├── src/
│   │   └── bot.js       # Основной файл бота
│   └── package.json
├── database/         # SQL схемы
├── scripts/          # Скрипты инициализации
└── docker-compose.yml
```

## ⚠️ Возможные проблемы

### PostgreSQL connection error
```bash
# Проверьте, что Docker контейнер запущен
docker ps | grep postgres

# Перезапустите контейнер
docker-compose restart postgres
```

### Port already in use
```bash
# Измените порты в .env файле
BACKEND_PORT=5001
NEXT_PUBLIC_API_URL=http://localhost:5001
```

### Authentication errors
```bash
# Перезапустите backend
cd backend && npm run dev
```

## 🎨 Дизайн-особенности (Frontend Design)

- Современный glass morphism эффекты
- Анимированные карточки
- Адаптивный дизайн
- Тёмная тема по умолчанию
- Микро-интеракты и hover-эффекты

## 📊 Особенности Frontend Design

В этом проекте я применил:
- ✨ Броский дизайн (bold aesthetics)
- ✅ Уникальные типографы
- ✅ Характерные цветовые схемы
- ✅ Анимированные переходы
- ✅ Глубокие тени и стеклянные эффекты
- ✅ Контекстные микро-интеракты

## 💬 Дизайнерские решения

1. **Color Palette**: Основные цвета — primary (фиолетовый), secondary (синий), dark (тёмный фон)
2. **Typography**: Встроенные шрифты, минималистичные и читаемые
3. **Layout**: Адаптивные сетки с glass эффектами
4. **Animations**: Fade-in, slide-up для плавного появления

## 🎯 Функциональность

### Frontend (Next.js + React)
- 📱 Полностью адаптивный интерфейс
- 🎨 Уникальный дизайн с вниманием к деталям
- 🔐 Безопасная аутентификация
- 💬 Интерактивный чат в модальных окнах
- 📊 Визуальные индикаторы статусов

### Backend (Express + TypeScript)
- 🔒 JWT аутентификация
- 🛡️ Валидация данных
- 📦 REST API
- ⚡ Оптимизированные запросы
- 🐛 Обработка ошибок

### Database (PostgreSQL)
- 📦 Надёжное хранение данных
- 🔐 Шифрование паролей
- 📈 Поддержка рейтингов
- 📋 История операций

### Telegram Bot
- 🤖 Полная интеграция
- 💬 Чаты между пользователями
- 📊 Управление сделками
- 👤 Профили пользователей

---

**Создано с помощью**: Claude Code + Frontend Design skill + Superpowers methodology
