const { pool } = require('../db/connection');
const { v4: uuidv4 } = require('uuid');

// GET /api/wallet/balance
const getBalance = async (req, res) => {
  const [rows] = await pool.query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
  res.json({ balance: rows[0].balance });
};

// GET /api/wallet/transactions
const getTransactions = async (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const offset = parseInt(req.query.offset) || 0;
  const [rows] = await pool.query(
    'SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [req.user.id, limit, offset]
  );
  const [countRow] = await pool.query('SELECT COUNT(*) as total FROM transactions WHERE user_id = ?', [req.user.id]);
  res.json({ transactions: rows, total: countRow[0].total });
};

// POST /api/wallet/deposit
const deposit = async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount < 10 || amount > 10000)
    return res.status(400).json({ message: 'Deposit must be between $10 and $10,000' });

  try {
    const conn = await pool.getConnection();
    await conn.beginTransaction();
    try {
      await conn.query('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, req.user.id]);
      const [updated] = await conn.query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
      await conn.query(
        'INSERT INTO transactions (user_id, type, amount, balance_after, status, ref, notes) VALUES (?,?,?,?,?,?,?)',
        [req.user.id, 'deposit', amount, updated[0].balance, 'completed', uuidv4(), `Deposit via card`]
      );
      await conn.commit();
      res.json({ message: 'Deposit successful', newBalance: updated[0].balance });
    } catch (err) {
      await conn.rollback(); throw err;
    } finally { conn.release(); }
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/wallet/withdraw
const withdraw = async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount < 20)
    return res.status(400).json({ message: 'Minimum withdrawal is $20' });

  try {
    const [rows] = await pool.query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
    if (rows[0].balance < amount)
      return res.status(400).json({ message: 'Insufficient balance' });

    const conn = await pool.getConnection();
    await conn.beginTransaction();
    try {
      await conn.query('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, req.user.id]);
      const [updated] = await conn.query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
      await conn.query(
        'INSERT INTO transactions (user_id, type, amount, balance_after, status, ref, notes) VALUES (?,?,?,?,?,?,?)',
        [req.user.id, 'withdrawal', amount, updated[0].balance, 'pending', uuidv4(), 'Withdrawal request']
      );
      await conn.commit();
      res.json({ message: 'Withdrawal requested successfully', newBalance: updated[0].balance });
    } catch (err) {
      await conn.rollback(); throw err;
    } finally { conn.release(); }
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/wallet/stats
const getStats = async (req, res) => {
  const [rows] = await pool.query(
    'SELECT total_wagered, total_won, (total_won - total_wagered) as net_profit FROM users WHERE id = ?',
    [req.user.id]
  );
  const [betCount] = await pool.query('SELECT COUNT(*) as count FROM bets WHERE user_id = ?', [req.user.id]);
  const [winCount] = await pool.query("SELECT COUNT(*) as count FROM bets WHERE user_id = ? AND outcome = 'win'", [req.user.id]);
  res.json({ ...rows[0], total_bets: betCount[0].count, total_wins: winCount[0].count });
};

module.exports = { getBalance, getTransactions, deposit, withdraw, getStats };
