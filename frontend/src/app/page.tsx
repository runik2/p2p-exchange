'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import TradeCard from '@/components/TradeCard';
import TradeDetailsModal from '@/components/TradeDetailsModal';
import axios from 'axios';

interface Trade {
  id: string;
  creator_id: string;
  trader_id?: string | null;
  trade_type: 'BUY' | 'SELL';
  from_currency: string;
  to_currency: string;
  amount: number;
  rate: number;
  status: string;
  booked_by?: string | null;
  creator?: {
    id: string;
    email: string;
    full_name?: string;
    rating: number;
  };
}

interface CreateTradeForm {
  trade_type: 'BUY' | 'SELL';
  from_currency: string;
  to_currency: string;
  amount: string;
  rate: string;
}

export default function Home() {
  const { user, isAuthenticated, isLoading, register, login } = useAuth();
  const [activeTrades, setActiveTrades] = useState<Trade[]>([]);
  const [selectedTrade, setSelectedTrade] = useState<string | null>(null);
  const [showCreateTrade, setShowCreateTrade] = useState(false);
  const [formData, setFormData] = useState<CreateTradeForm>({
    trade_type: 'BUY',
    from_currency: 'USD',
    to_currency: 'RUB',
    amount: '',
    rate: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchActiveTrades();
    }
  }, [isAuthenticated]);

  const fetchActiveTrades = async () => {
    try {
      const res = await axios.get('/api/trades/active');
      setActiveTrades(res.data.trades);
    } catch (error) {
      console.error('Failed to fetch trades:', error);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register(formData.from_currency, formData.to_currency, 'User');
      setShowCreateTrade(false);
      fetchActiveTrades();
    } catch (error: any) {
      alert(error.message || 'Ошибка регистрации');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = (e.target as any).email.value;
    const password = (e.target as any).password.value;
    try {
      await login(email, password);
      setShowCreateTrade(false);
      fetchActiveTrades();
    } catch (error: any) {
      alert(error.message || 'Ошибка входа');
    }
  };

  const handleCreateTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.isAdmin) {
      alert('Только администраторы могут создавать сделки');
      return;
    }

    try {
      setIsSubmitting(true);
      await axios.post(
        '/api/trades',
        {
          trade_type: formData.trade_type,
          from_currency: formData.from_currency,
          to_currency: formData.to_currency,
          amount: parseFloat(formData.amount),
          rate: parseFloat(formData.rate),
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setShowCreateTrade(false);
      fetchActiveTrades();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Ошибка создания сделки');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white">Загрузка...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card w-full max-w-md animate-slide-up">
          <h1 className="text-3xl font-bold text-white mb-2 text-center">
            P2P Exchange
          </h1>
          <p className="text-slate-400 text-center mb-6">
            Обмен валют P2P между пользователями
          </p>

          <div className="flex gap-4 mb-6">
            <button
              onClick={() => setShowCreateTrade(true)}
              className="flex-1 btn-primary"
            >
              Вход
            </button>
            <button
              onClick={() => setShowCreateTrade(true)}
              className="flex-1 btn-primary"
            >
              Регистрация
            </button>
          </div>

          <div className="card mt-6">
            <h3 className="text-lg font-semibold text-white mb-4">
              Демо-доступ
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Admin:</span>
                <span className="text-white">admin@p2p.local / admin123</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">User:</span>
                <span className="text-white">user@p2p.local / user123</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-16">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showCreateTrade && (
          <div className="card mb-6">
            <h2 className="text-2xl font-bold text-white mb-6">
              {user.isAdmin ? 'Создать сделку' : 'Добро пожаловать!'}
            </h2>

            {user.isAdmin ? (
              <form onSubmit={handleCreateTrade} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-2">Тип сделки</label>
                    <select
                      value={formData.trade_type}
                      onChange={(e) =>
                        setFormData({ ...formData, trade_type: e.target.value as 'BUY' | 'SELL' })
                      }
                      className="input"
                    >
                      <option value="BUY">Покупка</option>
                      <option value="SELL">Продажа</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-2">Из валюты</label>
                    <input
                      type="text"
                      value={formData.from_currency}
                      onChange={(e) =>
                        setFormData({ ...formData, from_currency: e.target.value.toUpperCase() })
                      }
                      className="input"
                      placeholder="USD"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-2">В валюту</label>
                    <input
                      type="text"
                      value={formData.to_currency}
                      onChange={(e) =>
                        setFormData({ ...formData, to_currency: e.target.value.toUpperCase() })
                      }
                      className="input"
                      placeholder="RUB"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-2">Сумма</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.amount}
                      onChange={(e) =>
                        setFormData({ ...formData, amount: e.target.value })
                      }
                      className="input"
                      placeholder="1000"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-2">Курс</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={formData.rate}
                      onChange={(e) =>
                        setFormData({ ...formData, rate: e.target.value })
                      }
                      className="input"
                      placeholder="92.5"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full"
                >
                  {isSubmitting ? 'Создание...' : 'Создать сделку'}
                </button>
              </form>
            ) : (
              <p className="text-slate-300">
                Привет, {user.full_name || user.email}! Бронируйте сделки и создавайте чаты с другими пользователями.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeTrades.map((trade) => (
            <TradeCard
              key={trade.id}
              trade={trade}
              onBook={() => alert('Функция бронируется в модальном окне')}
              onView={setSelectedTrade}
              isAuthenticated={isAuthenticated}
              currentUserId={user!.id}
            />
          ))}
        </div>

        {activeTrades.length === 0 && (
          <div className="card">
            <p className="text-slate-400 text-center py-8">
              Нет активных сделок. Зарегистрируйтесь, чтобы забронировать одну из них.
            </p>
          </div>
        )}
      </main>

      {selectedTrade && (
        <TradeDetailsModal
          tradeId={selectedTrade}
          onClose={() => setSelectedTrade(null)}
        />
      )}
    </div>
  );
}
