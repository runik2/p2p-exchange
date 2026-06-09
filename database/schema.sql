-- P2P Exchange Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    telegram_id BIGINT UNIQUE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    rating DECIMAL(3, 2) DEFAULT 5.00,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Trades (сделки) table
CREATE TABLE trades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id UUID REFERENCES users(id) ON DELETE CASCADE,
    trader_id UUID REFERENCES users(id) ON DELETE SET NULL,
    trade_type VARCHAR(50) NOT NULL, -- 'BUY' or 'SELL'
    from_currency VARCHAR(10) NOT NULL,
    to_currency VARCHAR(10) NOT NULL,
    amount DECIMAL(20, 8) NOT NULL,
    rate DECIMAL(20, 8) NOT NULL,
    status VARCHAR(50) DEFAULT 'ACTIVE', -- 'ACTIVE', 'BOOKED', 'COMPLETED', 'CANCELLED', 'DISPUTED'
    booked_by UUID REFERENCES users(id) ON DELETE SET NULL,
    booked_at TIMESTAMP,
    completed_at TIMESTAMP,
    dispute_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_trades_status (status),
    INDEX idx_trades_creator (creator_id),
    INDEX idx_trades_trader (trader_id),
    INDEX idx_trades_dates (created_at)
);

-- Messages in chat
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trade_id UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message_text TEXT NOT NULL,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_messages_trade (trade_id),
    INDEX idx_messages_sender (sender_id)
);

-- User ratings
CREATE TABLE ratings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rated_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating_value DECIMAL(2, 1) NOT NULL CHECK (rating_value >= 1 AND rating_value <= 5),
    comment TEXT,
    is_accepted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(rated_user_id, rating_user_id)
);

-- Trade history
CREATE TABLE trade_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trade_id UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    details JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_trade_history_trade (trade_id),
    INDEX idx_trade_history_user (user_id)
);

-- Telegram bot logs
CREATE TABLE bot_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id BIGINT,
    action TEXT NOT NULL,
    details JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default admin
INSERT INTO users (email, password_hash, full_name, is_admin, rating)
VALUES ('admin@p2p.local', '$2b$10$YourHashedPasswordHere', 'System Administrator', TRUE, 5.00)
ON CONFLICT (email) DO NOTHING;

-- Functions to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trades_updated_at BEFORE UPDATE ON trades
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate user rating average
CREATE OR REPLACE FUNCTION calculate_user_rating(user_id UUID)
RETURNS DECIMAL AS $$
BEGIN
    RETURN COALESCE(AVG(r.rating_value), 5.0);
END;
$$ LANGUAGE plpgsql;

-- Update ratings when a trade is completed
CREATE OR REPLACE FUNCTION update_ratings_after_trade_completion()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'COMPLETED' THEN
        -- Calculate average rating for creator
        UPDATE users
        SET rating = (SELECT AVG(rating_value) FROM ratings WHERE rated_user_id = NEW.creator_id)
        WHERE id = NEW.creator_id;

        -- Update rating for trader
        IF NEW.trader_id IS NOT NULL THEN
            UPDATE users
            SET rating = (SELECT AVG(rating_value) FROM ratings WHERE rated_user_id = NEW.trader_id)
            WHERE id = NEW.trader_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_trade_completion AFTER UPDATE ON trades
    FOR EACH ROW
    WHEN (OLD.status != NEW.status AND NEW.status = 'COMPLETED')
    EXECUTE FUNCTION update_ratings_after_trade_completion();
