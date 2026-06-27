-- ================================================================
--  LUXSTAKE CASINO — MySQL 8.0 DATABASE SCHEMA
--  Compatible with MySQL 8.0+
--  Run with:  mysql -u root -p < schema.sql
-- ================================================================

CREATE DATABASE IF NOT EXISTS casino_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE casino_db;

-- ================================================================
--  TABLE 1: USERS
-- ================================================================
CREATE TABLE IF NOT EXISTS users (
  id             INT            AUTO_INCREMENT PRIMARY KEY,
  username       VARCHAR(50)    NOT NULL,
  email          VARCHAR(100)   NOT NULL,
  password       VARCHAR(255)   NOT NULL,
  avatar         VARCHAR(10)    DEFAULT '🎰',
  role           ENUM('player','admin') DEFAULT 'player',
  balance        DECIMAL(12,2)  DEFAULT 1000.00,
  total_wagered  DECIMAL(14,2)  DEFAULT 0.00,
  total_won      DECIMAL(14,2)  DEFAULT 0.00,
  is_banned      BOOLEAN        DEFAULT FALSE,
  ban_reason     VARCHAR(255)   DEFAULT NULL,
  last_login_at  TIMESTAMP      NULL,
  created_at     TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_username UNIQUE (username),
  CONSTRAINT uq_users_email    UNIQUE (email)
);

-- ================================================================
--  TABLE 2: GAMES
-- ================================================================
CREATE TABLE IF NOT EXISTS games (
  id          INT           AUTO_INCREMENT PRIMARY KEY,
  slug        VARCHAR(100)  NOT NULL,
  name        VARCHAR(100)  NOT NULL,
  category    ENUM('slots','live','sports','originals','table') NOT NULL,
  provider    VARCHAR(80)   DEFAULT 'LuxStake Originals',
  thumbnail   VARCHAR(255)  DEFAULT '',
  rtp         DECIMAL(5,2)  DEFAULT 96.00,
  min_bet     DECIMAL(8,2)  DEFAULT 0.10,
  max_bet     DECIMAL(8,2)  DEFAULT 5000.00,
  is_popular  BOOLEAN       DEFAULT FALSE,
  is_new      BOOLEAN       DEFAULT FALSE,
  is_active   BOOLEAN       DEFAULT TRUE,
  created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_games_slug UNIQUE (slug)
);

-- ================================================================
--  TABLE 3: BETS
-- ================================================================
CREATE TABLE IF NOT EXISTS bets (
  id           INT            AUTO_INCREMENT PRIMARY KEY,
  user_id      INT            NOT NULL,
  game_id      INT            NOT NULL,
  bet_amount   DECIMAL(10,2)  NOT NULL,
  multiplier   DECIMAL(10,4)  DEFAULT 0.0000,
  payout       DECIMAL(10,2)  DEFAULT 0.00,
  profit       DECIMAL(10,2)  DEFAULT 0.00,
  outcome      ENUM('win','loss','push') NOT NULL,
  game_data    JSON           DEFAULT NULL,
  created_at   TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- ================================================================
--  TABLE 4: TRANSACTIONS
-- ================================================================
CREATE TABLE IF NOT EXISTS transactions (
  id            INT            AUTO_INCREMENT PRIMARY KEY,
  user_id       INT            NOT NULL,
  type          ENUM('deposit','withdrawal','bet','win','bonus','referral') NOT NULL,
  amount        DECIMAL(12,2)  NOT NULL,
  balance_after DECIMAL(12,2)  NOT NULL,
  status        ENUM('pending','completed','failed','cancelled') DEFAULT 'completed',
  ref           VARCHAR(64)    DEFAULT NULL,
  notes         VARCHAR(255)   DEFAULT NULL,
  created_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_transactions_ref UNIQUE (ref),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ================================================================
--  TABLE 5: PROMOTIONS
-- ================================================================
CREATE TABLE IF NOT EXISTS promotions (
  id           INT            AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(120)   NOT NULL,
  description  TEXT           DEFAULT NULL,
  badge        VARCHAR(30)    DEFAULT 'BONUS',
  badge_color  VARCHAR(20)    DEFAULT '#f5c518',
  image_url    VARCHAR(255)   DEFAULT NULL,
  bonus_type   ENUM('deposit_match','free_spins','cashback','rakeback','vip') DEFAULT 'deposit_match',
  bonus_value  DECIMAL(8,2)   DEFAULT NULL,
  wagering_req INT            DEFAULT 30,
  min_deposit  DECIMAL(8,2)   DEFAULT 20.00,
  max_bonus    DECIMAL(8,2)   DEFAULT 500.00,
  code         VARCHAR(30)    DEFAULT NULL,
  is_active    BOOLEAN        DEFAULT TRUE,
  expires_at   TIMESTAMP      NULL DEFAULT NULL,
  created_at   TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
);

-- ================================================================
--  TABLE 6: CHAT MESSAGES
-- ================================================================
CREATE TABLE IF NOT EXISTS chat_messages (
  id          INT          AUTO_INCREMENT PRIMARY KEY,
  user_id     INT          NOT NULL,
  username    VARCHAR(50)  NOT NULL,
  avatar      VARCHAR(10)  DEFAULT '🎰',
  message     TEXT         NOT NULL,
  room        VARCHAR(50)  DEFAULT 'general',
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ================================================================
--  TABLE 7: LEADERBOARD ENTRIES
-- ================================================================
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id             INT            AUTO_INCREMENT PRIMARY KEY,
  user_id        INT            NOT NULL,
  username       VARCHAR(50)    NOT NULL,
  avatar         VARCHAR(10)    DEFAULT '🎰',
  period         ENUM('daily','weekly','monthly','alltime') DEFAULT 'weekly',
  total_wagered  DECIMAL(14,2)  DEFAULT 0.00,
  total_profit   DECIMAL(14,2)  DEFAULT 0.00,
  rank_position  INT            DEFAULT 0,
  prize          DECIMAL(10,2)  DEFAULT 0.00,
  updated_at     TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_lb_user_period UNIQUE (user_id, period),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ================================================================
--  HELPER PROCEDURE — adds index only if it doesn't exist
-- ================================================================
DROP PROCEDURE IF EXISTS AddIndexIfNotExists;
DELIMITER $$
CREATE PROCEDURE AddIndexIfNotExists(
  IN tbl  VARCHAR(64),
  IN idx  VARCHAR(64),
  IN cols VARCHAR(255)
)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name   = tbl
      AND index_name   = idx
  ) THEN
    SET @sql = CONCAT('CREATE INDEX ', idx, ' ON ', tbl, ' (', cols, ')');
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

-- Users indexes
CALL AddIndexIfNotExists('users', 'idx_users_email',    'email');
CALL AddIndexIfNotExists('users', 'idx_users_username', 'username');
CALL AddIndexIfNotExists('users', 'idx_users_role',     'role');

-- Games indexes
CALL AddIndexIfNotExists('games', 'idx_games_category',  'category');
CALL AddIndexIfNotExists('games', 'idx_games_is_active', 'is_active');
CALL AddIndexIfNotExists('games', 'idx_games_popular',   'is_popular');

-- Bets indexes
CALL AddIndexIfNotExists('bets', 'idx_bets_user_id',    'user_id');
CALL AddIndexIfNotExists('bets', 'idx_bets_game_id',    'game_id');
CALL AddIndexIfNotExists('bets', 'idx_bets_outcome',    'outcome');
CALL AddIndexIfNotExists('bets', 'idx_bets_created_at', 'created_at');
CALL AddIndexIfNotExists('bets', 'idx_bets_user_date',  'user_id, created_at');

-- Transactions indexes
CALL AddIndexIfNotExists('transactions', 'idx_tx_user_id',    'user_id');
CALL AddIndexIfNotExists('transactions', 'idx_tx_type',       'type');
CALL AddIndexIfNotExists('transactions', 'idx_tx_status',     'status');
CALL AddIndexIfNotExists('transactions', 'idx_tx_created_at', 'created_at');

-- Promotions indexes
CALL AddIndexIfNotExists('promotions', 'idx_promos_is_active', 'is_active');
CALL AddIndexIfNotExists('promotions', 'idx_promos_code',      'code');

-- Chat indexes
CALL AddIndexIfNotExists('chat_messages', 'idx_chat_room',       'room');
CALL AddIndexIfNotExists('chat_messages', 'idx_chat_created_at', 'created_at');
CALL AddIndexIfNotExists('chat_messages', 'idx_chat_user_id',    'user_id');

-- Leaderboard indexes
CALL AddIndexIfNotExists('leaderboard_entries', 'idx_lb_period', 'period');
CALL AddIndexIfNotExists('leaderboard_entries', 'idx_lb_rank',   'rank_position');

-- Clean up helper
DROP PROCEDURE IF EXISTS AddIndexIfNotExists;

-- ================================================================
--  VIEWS
-- ================================================================
CREATE OR REPLACE VIEW v_leaderboard_weekly AS
SELECT
  u.id, u.username, u.avatar,
  SUM(b.bet_amount)                                          AS total_wagered,
  SUM(b.payout)                                             AS total_won,
  SUM(b.profit)                                             AS net_profit,
  COUNT(b.id)                                               AS total_bets,
  SUM(CASE WHEN b.outcome = 'win' THEN 1 ELSE 0 END)       AS total_wins,
  RANK() OVER (ORDER BY SUM(b.bet_amount) DESC)             AS rank_position
FROM bets b
JOIN users u ON u.id = b.user_id
WHERE b.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
  AND u.is_banned = FALSE
GROUP BY u.id, u.username, u.avatar
ORDER BY total_wagered DESC;

CREATE OR REPLACE VIEW v_leaderboard_alltime AS
SELECT
  id, username, avatar, total_wagered, total_won,
  (total_won - total_wagered)               AS net_profit,
  RANK() OVER (ORDER BY total_wagered DESC) AS rank_position
FROM users
WHERE is_banned = FALSE
ORDER BY total_wagered DESC;

CREATE OR REPLACE VIEW v_user_stats AS
SELECT
  u.id, u.username, u.email, u.avatar, u.balance,
  u.total_wagered, u.total_won,
  (u.total_won - u.total_wagered)                              AS net_profit,
  COUNT(b.id)                                                  AS total_bets,
  SUM(CASE WHEN b.outcome = 'win' THEN 1 ELSE 0 END)          AS total_wins,
  ROUND(
    SUM(CASE WHEN b.outcome = 'win' THEN 1 ELSE 0 END)
    / NULLIF(COUNT(b.id), 0) * 100, 2
  )                                                            AS win_rate_pct,
  MAX(b.payout)                                               AS biggest_win,
  MAX(b.multiplier)                                           AS biggest_multiplier
FROM users u
LEFT JOIN bets b ON b.user_id = u.id
GROUP BY u.id, u.username, u.email, u.avatar, u.balance, u.total_wagered, u.total_won;

CREATE OR REPLACE VIEW v_recent_big_wins AS
SELECT
  b.id, u.username, u.avatar,
  g.name AS game_name,
  b.bet_amount, b.multiplier, b.payout, b.created_at
FROM bets b
JOIN users u ON u.id = b.user_id
JOIN games g ON g.id = b.game_id
WHERE b.outcome = 'win' AND b.payout > 100
ORDER BY b.created_at DESC
LIMIT 50;

-- ================================================================
--  STORED PROCEDURE: RefreshLeaderboard
-- ================================================================
DROP PROCEDURE IF EXISTS RefreshLeaderboard;
DELIMITER $$
CREATE PROCEDURE RefreshLeaderboard(IN p_period VARCHAR(20))
BEGIN
  DECLARE v_days INT DEFAULT NULL;
  SET v_days = CASE p_period
    WHEN 'daily'   THEN 1
    WHEN 'weekly'  THEN 7
    WHEN 'monthly' THEN 30
    ELSE NULL
  END;

  DELETE FROM leaderboard_entries WHERE period = p_period;

  IF v_days IS NOT NULL THEN
    INSERT INTO leaderboard_entries
      (user_id, username, avatar, period, total_wagered, total_profit, rank_position)
    SELECT
      u.id, u.username, u.avatar, p_period,
      SUM(b.bet_amount),
      SUM(b.profit),
      RANK() OVER (ORDER BY SUM(b.bet_amount) DESC)
    FROM bets b
    JOIN users u ON u.id = b.user_id
    WHERE b.created_at >= DATE_SUB(NOW(), INTERVAL v_days DAY)
      AND u.is_banned = FALSE
    GROUP BY u.id, u.username, u.avatar;
  ELSE
    INSERT INTO leaderboard_entries
      (user_id, username, avatar, period, total_wagered, total_profit, rank_position)
    SELECT
      id, username, avatar, 'alltime',
      total_wagered,
      (total_won - total_wagered),
      RANK() OVER (ORDER BY total_wagered DESC)
    FROM users
    WHERE is_banned = FALSE;
  END IF;
END$$
DELIMITER ;

-- ================================================================
--  SEED DATA — PROMOTIONS
-- ================================================================
INSERT IGNORE INTO promotions
  (title, description, badge, badge_color, bonus_type, bonus_value, wagering_req, min_deposit, max_bonus, code)
VALUES
  ('Welcome Bonus 200%',
   'Get 200% on your first deposit up to $500. Use code WELCOME200.',
   'HOT', '#ef4444', 'deposit_match', 200, 40, 20, 500, 'WELCOME200'),
  ('Weekly Cashback 10%',
   'Get 10% cashback every Monday on losses from the previous week.',
   'WEEKLY', '#8b5cf6', 'cashback', 10, 5, 10, 200, NULL),
  ('50 Free Spins',
   'Deposit $30+ and receive 50 free spins on Gates of Olympus.',
   'FREE SPINS', '#06b6d4', 'free_spins', 50, 25, 30, NULL, 'SPINS50'),
  ('VIP Rakeback',
   'VIP members enjoy up to 25% rakeback on every bet placed.',
   'VIP', '#f5c518', 'rakeback', 25, 1, 0, NULL, NULL),
  ('Friday Reload 50%',
   'Every Friday get 50% bonus on deposits up to $300.',
   'FRIDAY', '#22c55e', 'deposit_match', 50, 30, 20, 300, 'FRIDAY50');

-- ================================================================
--  SEED DATA — ADMIN USER
--  After import, update password:
--  UPDATE users SET password='<bcrypt_hash>' WHERE username='admin';
-- ================================================================
INSERT IGNORE INTO users (username, email, password, role, balance, avatar)
VALUES ('admin', 'admin@luxstake.com', 'REPLACE_WITH_BCRYPT_HASH', 'admin', 999999.00, '👑');

-- ================================================================
--  VERIFY (uncomment to check)
-- ================================================================
-- SHOW TABLES;
-- SELECT TABLE_NAME, TABLE_ROWS FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'casino_db';