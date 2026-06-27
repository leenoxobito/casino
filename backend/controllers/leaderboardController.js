const { pool } = require('../db/connection');

// GET /api/leaderboard?period=weekly
const getLeaderboard = async (req, res) => {
  const period = req.query.period || 'weekly';
  const validPeriods = ['daily', 'weekly', 'monthly', 'alltime'];
  if (!validPeriods.includes(period))
    return res.status(400).json({ message: 'Invalid period' });

  try {
    let sql;
    if (period === 'alltime') {
      sql = `
        SELECT u.id, u.username, u.avatar,
               u.total_wagered, u.total_won,
               (u.total_won - u.total_wagered) as net_profit,
               RANK() OVER (ORDER BY u.total_wagered DESC) as rank_position
        FROM users u
        WHERE u.is_banned = FALSE
        ORDER BY u.total_wagered DESC
        LIMIT 50
      `;
    } else {
      const intervals = { daily: '1 DAY', weekly: '7 DAY', monthly: '30 DAY' };
      sql = `
        SELECT u.id, u.username, u.avatar,
               SUM(b.bet_amount) as total_wagered,
               SUM(b.payout) as total_won,
               SUM(b.profit) as net_profit,
               RANK() OVER (ORDER BY SUM(b.bet_amount) DESC) as rank_position
        FROM bets b
        JOIN users u ON u.id = b.user_id
        WHERE b.created_at >= DATE_SUB(NOW(), INTERVAL ${intervals[period]})
          AND u.is_banned = FALSE
        GROUP BY u.id, u.username, u.avatar
        ORDER BY total_wagered DESC
        LIMIT 50
      `;
    }
    const [rows] = await pool.query(sql);
    res.json({ period, leaderboard: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/leaderboard/my-rank
const getMyRank = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT rank_position FROM (
        SELECT id, RANK() OVER (ORDER BY total_wagered DESC) as rank_position
        FROM users WHERE is_banned = FALSE
      ) ranked WHERE id = ?
    `, [req.user.id]);
    res.json({ rank: rows[0]?.rank_position || null });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getLeaderboard, getMyRank };
