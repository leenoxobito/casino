const { pool } = require('../db/connection');

// GET /api/chat/messages?room=general
const getMessages = async (req, res) => {
  const room = req.query.room || 'general';
  try {
    const [rows] = await pool.query(
      'SELECT * FROM chat_messages WHERE room = ? ORDER BY created_at DESC LIMIT 50',
      [room]
    );
    res.json({ messages: rows.reverse() });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getMessages };
