'use client';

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

interface TradeCardProps {
  trade: Trade;
  onBook: (tradeId: string) => void;
  onView: (tradeId: string) => void;
  isAuthenticated: boolean;
  currentUserId: string;
}

export default function TradeCard({ trade, onBook, onView, isAuthenticated, currentUserId }: TradeCardProps) {
  const isBookedByUser = trade.booked_by === currentUserId;
  const isCreator = trade.creator_id === currentUserId;

  return (
    <div className="card cursor-pointer" onClick={() => onView(trade.id)}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`px-3 py-1 rounded-lg font-semibold ${
              trade.trade_type === 'BUY'
                ? 'bg-green-500/20 text-green-400'
                : 'bg-red-500/20 text-red-400'
            }`}
          >
            {trade.trade_type}
          </div>
          <div className="status-${trade.status.toLowerCase()} text-sm">
            {trade.status}
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-white">
            {trade.amount.toFixed(2)}
          </div>
          <div className="text-sm text-slate-400">
            {trade.from_currency}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-slate-300">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <span>{trade.creator?.full_name || trade.creator?.email}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-yellow-400 flex items-center gap-1">
            ★
            <span className="text-white font-semibold">
              {trade.creator?.rating.toFixed(1)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-700/50">
        <div className="text-slate-400 text-sm">
          <span className="text-white font-semibold">
            {trade.rate}
          </span>{' '}
          {trade.to_currency}/{trade.from_currency}
        </div>
        <div className="text-slate-400 text-sm">
          {trade.booked_by ? 'Забронировано' : 'Свободно'}
        </div>
      </div>

      {isBookedByUser && (
        <div className="mt-4 p-3 bg-yellow-500/20 rounded-lg">
          <p className="text-yellow-400 text-sm font-medium">
            ✓ Вы забронировали эту сделку
          </p>
        </div>
      )}

      {isCreator && trade.booked_by && (
        <div className="mt-4 p-3 bg-green-500/20 rounded-lg">
          <p className="text-green-400 text-sm font-medium">
            ✓ {trade.trader_id && <span>{'Забронировано'}</span>}
          </p>
        </div>
      )}
    </div>
  );
}
