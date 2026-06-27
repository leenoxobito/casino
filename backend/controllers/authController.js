const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../db/connection');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

// POST /api/auth/register
const register = async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password)
    return res.status(400).json({ message: 'All fields are required' });
  if (password.length < 6)
    return res.status(400).json({ message: 'Password must be at least 6 characters' });

  try {
    const [exists] = await pool.query(
      'SELECT id FROM users WHERE email = ? OR username = ?', [email, username]
    );
    if (exists.length) return res.status(409).json({ message: 'Email or username already taken' });

    const hashed = await bcrypt.hash(password, 12);
    const avatars = ['🎰','🃏','🎲','🎯','🏆','💎','🌟','🔥'];
    const avatar = avatars[Math.floor(Math.random() * avatars.length)];
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password, avatar) VALUES (?, ?, ?, ?)',
      [username, email, hashed, avatar]
    );
    const userId = result.insertId;

    // Log welcome bonus transaction
    await pool.query(
      'INSERT INTO transactions (user_id, type, amount, balance_after, status, ref, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, 'bonus', 1000.00, 1000.00, 'completed', uuidv4(), 'Welcome bonus $1000']
    );

    const token = signToken(userId);
    res.status(201).json({
      token,
      user: { id: userId, username, email, avatar, balance: 1000.00, role: 'player' }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email and password required' });

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });

    const user = rows[0];
    if (user.is_banned) return res.status(403).json({ message: 'Account suspended' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken(user.id);
    res.json({
      token,
      user: {
        id: user.id, username: user.username, email: user.email,
        avatar: user.avatar, balance: user.balance, role: user.role
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ user: req.user });
};

module.exports = { register, login, getMe };
