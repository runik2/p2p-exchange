#!/bin/bash

echo "🚀 Installing P2P Exchange dependencies..."
echo ""

# Backend
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Frontend
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

# Bot
echo "📦 Installing bot dependencies..."
cd tg-bot
npm install
cd ..

echo ""
echo "✨ All dependencies installed successfully!"
echo ""
echo "📋 Next steps:"
echo "  1. Copy .env.example to .env and configure it"
echo "  2. Run: docker-compose up -d"
echo "  3. Run: cd scripts && npx ts-node init-db.ts"
echo "  4. Start frontend: cd frontend && npm run dev"
echo "  5. Start backend: cd backend && npm run dev"
echo "  6. Start bot: cd tg-bot && npm start"
echo ""
