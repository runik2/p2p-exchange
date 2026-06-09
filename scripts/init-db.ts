import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function initDatabase() {
  try {
    console.log('🚀 Начало инициализации базы данных...\n');

    // Хеширование паролей
    const adminPassword = await bcrypt.hash('admin123', 10);
    const userPassword = await bcrypt.hash('user123', 10);

    // Создание пользователей
    console.log('👥 Создание пользователей...');

    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, rating, is_admin)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         full_name = EXCLUDED.full_name
       RETURNING id`,
      [
        'admin@p2p.local',
        adminPassword,
        'System Administrator',
        5.00,
        true,
      ]
    );
    console.log('  ✅ Admin создан: admin@p2p.local / admin123');

    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, rating, is_admin)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         full_name = EXCLUDED.full_name
       RETURNING id`,
      [
        'user@p2p.local',
        userPassword,
        'Regular User',
        5.00,
        false,
      ]
    );
    console.log('  ✅ User создан: user@p2p.local / user123');

    // Создание тестовых сделок (если админ существует)
    console.log('\n💼 Создание тестовых сделок...');

    const adminResult = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      ['admin@p2p.local']
    );

    if (adminResult.rows.length > 0) {
      const trades = [
        {
          trade_type: 'BUY',
          from_currency: 'USD',
          to_currency: 'RUB',
          amount: 1000,
          rate: 92.5,
        },
        {
          trade_type: 'SELL',
          from_currency: 'RUB',
          to_currency: 'USD',
          amount: 50000,
          rate: 0.0108,
        },
        {
          trade_type: 'BUY',
          from_currency: 'EUR',
          to_currency: 'USD',
          amount: 500,
          rate: 1.08,
        },
      ];

      for (const trade of trades) {
        await pool.query(
          `INSERT INTO trades (creator_id, trade_type, from_currency, to_currency, amount, rate)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT DO NOTHING`,
          [
            adminResult.rows[0].id,
            trade.trade_type,
            trade.from_currency,
            trade.to_currency,
            trade.amount,
            trade.rate,
          ]
        );
      }

      console.log(`  ✅ Создано ${trades.length} тестовых сделок`);

      // Добавляем в историю
      const trade = await pool.query(
        `SELECT id FROM trades ORDER BY created_at DESC LIMIT 1`
      );

      if (trade.rows.length > 0) {
        await pool.query(
          `INSERT INTO trade_history (trade_id, user_id, action, details)
           VALUES ($1, $2, $3, $4)`,
          [trade.rows[0].id, adminResult.rows[0].id, 'TRADE_CREATED', {}]
        );
      }
    }

    console.log('\n✨ Инициализация завершена!');
    console.log('\n📊 Доступные пользователи:');
    console.log('  • Admin: admin@p2p.local / admin123');
    console.log('  • User: user@p2p.local / user123\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Ошибка инициализации:', error);
    process.exit(1);
  }
}

initDatabase();
