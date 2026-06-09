'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import axios from 'axios';

interface Trade {
  id: string;
  creator_id: string;
  trader_id?: string | null;
  trade_type: string;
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
  };
  messages?: any[];
}

interface TradeDetailsModalProps {
  tradeId: string | null;
  onClose: () => void;
}

export default function TradeDetailsModal({ tradeId, onClose }: TradeDetailsModalProps) {
  const { token } = useAuth();
  const [trade, setTrade] = useState<Trade | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (tradeId) {
      fetchTradeAndMessages();
    }
  }, [tradeId]);

  const fetchTradeAndMessages = async () => {
    try {
      setIsLoading(true);
      const [tradeRes, messagesRes] = await Promise.all([
        axios.get(`/api/trades/${tradeId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`/api/messages/${tradeId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      setTrade(tradeRes.data.trade);
      setMessages(messagesRes.data.messages || []);
    } catch (error) {
      console.error('Failed to fetch trade details:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !tradeId) return;

    try {
      setIsSending(true);
      await axios.post(
        `/api/messages/${tradeId}`,
        { message_text: newMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewMessage('');
      await fetchTradeAndMessages();
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSending(false);
    }
  };

  const handleBook = async () => {
    if (!tradeId) return;

    try {
      await axios.post(
        `/api/trades/${tradeId}/book`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchTradeAndMessages();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Ошибка бронирования');
    }
  };

  const handleComplete = async () => {
    if (!tradeId) return;

    try {
      await axios.post(
        `/api/trades/${tradeId}/complete`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchTradeAndMessages();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Ошибка завершения');
    }
  };

  const handleCancel = async () => {
    if (!tradeId) return;

    if (!confirm('Вы уверены, что хотите отменить эту сделку?')) return;

    try {
      await axios.post(
        `/api/trades/${tradeId}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchTradeAndMessages();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Ошибка отмены');
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="text-white">Загрузка...</div>
      </div>
    );
  }

  if (!trade) return null;

  const isBookedByUser = trade.booked_by === token;
  const isCreator = trade.creator_id === token;
  const isCompleted = trade.status === 'COMPLETED';

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-slate-700 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {trade.trade_type} {trade.amount.toFixed(2)} {trade.from_currency}
            </h2>
            <p className="text-slate-400">
              {trade.to_currency}/{trade.from_currency} = {trade.rate}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="card">
              <h3 className="text-lg font-semibold text-white mb-4">Информация о сделке</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-slate-400">Статус:</span>
                  <span className="status-{trade.status.toLowerCase()}">
                    {trade.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Курс:</span>
                  <span className="text-white font-semibold">
                    {trade.rate} {trade.to_currency}/{trade.from_currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Количество:</span>
                  <span className="text-white font-semibold">
                    {trade.amount.toFixed(2)}
                  </span>
                </div>
                {trade.booked_by && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Забронировано:</span>
                      <span className="text-white">
                        {trade.booked_by}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-white mb-4">Участники</h3>
              <div className="space-y-3">
                <div className="p-3 bg-slate-900/50 rounded-lg">
                  <div className="text-sm text-slate-400">Создатель</div>
                  <div className="text-white font-semibold">
                    {trade.creator?.full_name || trade.creator?.email}
                  </div>
                  <div className="text-yellow-400 text-sm mt-1">
                    ★ {trade.creator?.rating.toFixed(1)}
                  </div>
                </div>
                {trade.trader_id && (
                  <div className="p-3 bg-slate-900/50 rounded-lg">
                    <div className="text-sm text-slate-400">Трейдер</div>
                    <div className="text-white font-semibold">
                      Трейдер
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card flex-1">
            <h3 className="text-lg font-semibold text-white mb-4">Чат</h3>
            <div className="space-y-4 mb-4 max-h-64 overflow-y-auto">
              {messages.length === 0 ? (
                <p className="text-slate-400 text-center py-4">
                  Сообщений пока нет
                </p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-lg ${
                      msg.sender_id === token
                        ? 'bg-primary/20 ml-8'
                        : 'bg-slate-700/50'
                    }`}
                  >
                    <div className="text-sm text-slate-400 mb-1">
                      {msg.sender?.full_name || msg.sender?.email}
                    </div>
                    <div className="text-white">{msg.message_text}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      {new Date(msg.created_at).toLocaleString('ru')}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-3">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Введите сообщение..."
                className="input flex-1"
                disabled={isCompleted}
              />
              <button
                type="submit"
                disabled={isSending || isCompleted}
                className="btn-primary px-6 py-2"
              >
                Отправить
              </button>
            </form>
          </div>
        </div>

        <div className="p-6 border-t border-slate-700 flex gap-3 justify-end">
          {!isCompleted && isBookedByUser && (
            <button
              onClick={handleComplete}
              className="bg-green-500/20 hover:bg-green-500/40 text-green-400 px-4 py-2 rounded-lg transition-all"
            >
              Завершить сделку
            </button>
          )}
          {isBookedByUser && !isCompleted && (
            <button
              onClick={handleCancel}
              className="bg-red-500/20 hover:bg-red-500/40 text-red-400 px-4 py-2 rounded-lg transition-all"
            >
              Отменить
            </button>
          )}
          {isCreator && trade.booked_by && (
            <button className="bg-blue-500/20 hover:bg-blue-500/40 text-blue-400 px-4 py-2 rounded-lg transition-all">
              {trade.trader_id ? 'Трейдер найден' : 'Ожидание трейдера'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
