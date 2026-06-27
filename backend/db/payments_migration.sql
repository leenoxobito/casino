USE casino_db;

-- ── PAYMENTS table ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id                INT            AUTO_INCREMENT PRIMARY KEY,
  user_id           INT            NOT NULL,
  type              ENUM('deposit','withdrawal') NOT NULL,
  gateway           ENUM('stripe','nowpayments','bank','manual') NOT NULL,
  gateway_ref       VARCHAR(255)   DEFAULT NULL,
  gateway_status    VARCHAR(50)    DEFAULT 'pending',
  amount_usd        DECIMAL(12,2)  NOT NULL,
  amount_crypto     DECIMAL(18,8)  DEFAULT NULL,
  crypto_currency   VARCHAR(10)    DEFAULT NULL,
  crypto_address    VARCHAR(255)   DEFAULT NULL,
  status            ENUM('pending','processing','completed','failed','cancelled','refunded') DEFAULT 'pending',
  credited          BOOLEAN        DEFAULT FALSE,
  metadata          JSON           DEFAULT NULL,
  failure_reason    VARCHAR(255)   DEFAULT NULL,
  completed_at      TIMESTAMP      NULL,
  created_at        TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes only if they don't already exist
DROP PROCEDURE IF EXISTS AddIndexIfNotExists;
DELIMITER $$
CREATE PROCEDURE AddIndexIfNotExists(
  IN tbl VARCHAR(64),
  IN idx VARCHAR(64),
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

CALL AddIndexIfNotExists('payments', 'idx_payments_user_id',     'user_id');
CALL AddIndexIfNotExists('payments', 'idx_payments_gateway_ref', 'gateway_ref');
CALL AddIndexIfNotExists('payments', 'idx_payments_status',      'status');
CALL AddIndexIfNotExists('payments', 'idx_payments_type',        'type');

-- ── WITHDRAWAL REQUESTS table ────────────────────────────────
CREATE TABLE IF NOT EXISTS withdrawal_requests (
  id              INT            AUTO_INCREMENT PRIMARY KEY,
  user_id         INT            NOT NULL,
  payment_id      INT            DEFAULT NULL,
  amount          DECIMAL(12,2)  NOT NULL,
  method          VARCHAR(50)    NOT NULL,
  destination     VARCHAR(500)   NOT NULL,
  status          ENUM('pending','approved','rejected','processing','completed') DEFAULT 'pending',
  admin_note      VARCHAR(500)   DEFAULT NULL,
  processed_by    INT            DEFAULT NULL,
  processed_at    TIMESTAMP      NULL,
  created_at      TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (payment_id)   REFERENCES payments(id),
  FOREIGN KEY (processed_by) REFERENCES users(id)
);

CALL AddIndexIfNotExists('withdrawal_requests', 'idx_wr_user_id', 'user_id');
CALL AddIndexIfNotExists('withdrawal_requests', 'idx_wr_status',  'status');

DROP PROCEDURE IF EXISTS AddIndexIfNotExists;