const { pool } = require('../db/connection');
const { v4: uuidv4 } = require('uuid');

// ── POST /api/payments/withdraw/request ──────────────────────
const requestWithdrawal = async (req, res) => {
  const { amount, method, destination } = req.body;
  const userId = req.user.id;

  if (!amount || amount < 20)
    return res.status(400).json({ message: 'Minimum withdrawal is $20' });
  if (!method || !destination)
    return res.status(400).json({ message: 'Method and destination required' });

  const allowedMethods = ['crypto-btc', 'crypto-eth', 'crypto-usdt',
  'crypto-btc-w', 'crypto-eth-w', 'crypto-usdt-w',
  'paypal', 'paypal-w',
  'bank', 'bank-w',
  'skrill', 'skrill-w',
  'card-w',];
  if (!allowedMethods.includes(method))
    return res.status(400).json({ message: 'Invalid withdrawal method' });

  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    // Check balance
    const [userRows] = await conn.query(
      'SELECT balance FROM users WHERE id = ? FOR UPDATE', [userId]
    );
    if (userRows[0].balance < amount)
      return res.status(400).json({ message: 'Insufficient balance' });

    // Check for pending withdrawals (prevent duplicate requests)
    const [pending] = await conn.query(
      `SELECT COUNT(*) as cnt FROM withdrawal_requests
       WHERE user_id = ? AND status IN ('pending','processing')`,
      [userId]
    );
    if (pending[0].cnt >= 3)
      return res.status(400).json({ message: 'You already have pending withdrawal requests' });

    // Deduct balance immediately (holds the funds)
    await conn.query(
      'UPDATE users SET balance = balance - ? WHERE id = ?',
      [amount, userId]
    );

    const [updatedUser] = await conn.query('SELECT balance FROM users WHERE id = ?', [userId]);
    const newBalance = updatedUser[0].balance;

    // Create payment record
    const [payResult] = await conn.query(
      `INSERT INTO payments
         (user_id, type, gateway, amount_usd, status, credited, metadata)
       VALUES (?, 'withdrawal', 'manual', ?, 'pending', FALSE, ?)`,
      [userId, amount, JSON.stringify({ method, destination })]
    );

    // Create withdrawal request
    const [wrResult] = await conn.query(
      `INSERT INTO withdrawal_requests
         (user_id, payment_id, amount, method, destination, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [userId, payResult.insertId, amount, method, destination]
    );

    // Log as pending transaction
    await conn.query(
      `INSERT INTO transactions
         (user_id, type, amount, balance_after, status, ref, notes)
       VALUES (?, 'withdrawal', ?, ?, 'pending', ?, ?)`,
      [userId, amount, newBalance, uuidv4(), `Withdrawal request via ${method} — pending admin approval`]
    );

    await conn.commit();
    res.json({
      message: 'Withdrawal request submitted. Processing within 24 hours.',
      requestId: wrResult.insertId,
      newBalance,
    });
  } catch (err) {
    await conn.rollback();
    console.error('requestWithdrawal error:', err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
};

// ── GET /api/payments/withdraw/my-requests ───────────────────
const getMyWithdrawals = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT wr.*, p.gateway_status
     FROM withdrawal_requests wr
     LEFT JOIN payments p ON p.id = wr.payment_id
     WHERE wr.user_id = ?
     ORDER BY wr.created_at DESC
     LIMIT 20`,
    [req.user.id]
  );
  res.json({ requests: rows });
};

// ── ADMIN: GET /api/admin/withdrawals ───────────────────────
const adminGetWithdrawals = async (req, res) => {
  const status = req.query.status || 'pending';
  const [rows] = await pool.query(
    `SELECT wr.*, u.username, u.email, u.balance as user_balance
     FROM withdrawal_requests wr
     JOIN users u ON u.id = wr.user_id
     WHERE wr.status = ?
     ORDER BY wr.created_at ASC`,
    [status]
  );
  res.json({ requests: rows });
};

// ── ADMIN: POST /api/admin/withdrawals/:id/approve ───────────
const adminApprove = async (req, res) => {
  const { id } = req.params;
  const { admin_note } = req.body;
  const adminId = req.user.id;

  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    const [rows] = await conn.query(
      'SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE', [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Request not found' });
    const wr = rows[0];

    if (wr.status !== 'pending')
      return res.status(400).json({ message: `Already ${wr.status}` });

    // Mark as approved/processing
    await conn.query(
      `UPDATE withdrawal_requests
       SET status='approved', admin_note=?, processed_by=?, processed_at=NOW()
       WHERE id=?`,
      [admin_note || null, adminId, id]
    );

    await conn.query(
      `UPDATE payments SET status='processing', gateway_status='approved'
       WHERE id=?`,
      [wr.payment_id]
    );

    // Update the transaction note
    await conn.query(
      `UPDATE transactions SET status='completed', notes=CONCAT(notes, ' — APPROVED')
       WHERE user_id=? AND type='withdrawal' AND status='pending'
       ORDER BY created_at DESC LIMIT 1`,
      [wr.user_id]
    );

    await conn.commit();
    res.json({ message: `Withdrawal #${id} approved` });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
};

// ── ADMIN: POST /api/admin/withdrawals/:id/reject ────────────
const adminReject = async (req, res) => {
  const { id } = req.params;
  const { admin_note } = req.body;
  const adminId = req.user.id;

  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    const [rows] = await conn.query(
      'SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE', [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    const wr = rows[0];

    if (wr.status !== 'pending')
      return res.status(400).json({ message: `Already ${wr.status}` });

    // Refund balance back to user
    await conn.query(
      'UPDATE users SET balance = balance + ? WHERE id = ?',
      [wr.amount, wr.user_id]
    );

    const [userRows] = await conn.query('SELECT balance FROM users WHERE id = ?', [wr.user_id]);

    await conn.query(
      `UPDATE withdrawal_requests
       SET status='rejected', admin_note=?, processed_by=?, processed_at=NOW()
       WHERE id=?`,
      [admin_note || 'Rejected by admin', adminId, id]
    );

    await conn.query(
      `UPDATE payments SET status='failed', failure_reason=? WHERE id=?`,
      [admin_note || 'Rejected', wr.payment_id]
    );

    // Refund transaction log
    await conn.query(
      `INSERT INTO transactions (user_id, type, amount, balance_after, status, ref, notes)
       VALUES (?, 'deposit', ?, ?, 'completed', ?, 'Withdrawal rejected — funds returned')`,
      [wr.user_id, wr.amount, userRows[0].balance, uuidv4()]
    );

    await conn.commit();
    res.json({ message: `Withdrawal #${id} rejected and funds returned to user` });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
};

// ── GET /api/payments/history ────────────────────────────────
const getPaymentHistory = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, wr.destination, wr.method as wr_method
     FROM payments p
     LEFT JOIN withdrawal_requests wr ON wr.payment_id = p.id
     WHERE p.user_id = ?
     ORDER BY p.created_at DESC
     LIMIT 30`,
    [req.user.id]
  );
  res.json({ payments: rows });
};

module.exports = {
  requestWithdrawal, getMyWithdrawals, getPaymentHistory,
  adminGetWithdrawals, adminApprove, adminReject,
};
