const { pool } = require('../db/connection');
const { v4: uuidv4 } = require('uuid');

// GET /api/promotions
const getAllPromotions = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM promotions WHERE is_active = TRUE ORDER BY created_at DESC'
    );
    res.json({ promotions: rows });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/promotions/claim
const claimPromotion = async (req, res) => {
  const { code, deposit_amount } = req.body;
  if (!code) return res.status(400).json({ message: 'Promo code required' });

  try {
    const [promoRows] = await pool.query(
      'SELECT * FROM promotions WHERE code = ? AND is_active = TRUE', [code.toUpperCase()]
    );
    if (!promoRows.length) return res.status(404).json({ message: 'Invalid or expired promo code' });
    const promo = promoRows[0];

    if (promo.bonus_type === 'deposit_match') {
      const bonusAmount = Math.min((deposit_amount * promo.bonus_value) / 100, promo.max_bonus);
      const conn = await pool.getConnection();
      await conn.beginTransaction();
      try {
        await conn.query('UPDATE users SET balance = balance + ? WHERE id = ?', [bonusAmount, req.user.id]);
        const [updated] = await conn.query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
        await conn.query(
          'INSERT INTO transactions (user_id, type, amount, balance_after, status, ref, notes) VALUES (?,?,?,?,?,?,?)',
          [req.user.id, 'bonus', bonusAmount, updated[0].balance, 'completed', uuidv4(), `Promo: ${promo.title}`]
        );
        await conn.commit();
        res.json({ message: `Bonus of $${bonusAmount.toFixed(2)} applied!`, bonusAmount, newBalance: updated[0].balance });
      } catch (err) {
        await conn.rollback(); throw err;
      } finally { conn.release(); }
    } else {
      res.json({ message: `Promo "${promo.title}" noted. Bonus will be applied automatically.`, promo });
    }
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getAllPromotions, claimPromotion };
