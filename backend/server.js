require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const { Server } = require('socket.io');
const rateLimit = require('express-rate-limit');
const { connectDB, pool } = require('./db/connection');
const logger = require('./config/logger');
const jwt = require('jsonwebtoken');
const fs = require('fs');

if (process.env.NODE_ENV === 'production' && !fs.existsSync('logs')) {
  fs.mkdirSync('logs');
}

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL, methods: ['GET','POST'], credentials: true },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Stripe webhook needs raw body BEFORE express.json()
app.use('/api/payments/stripe/webhook',
  express.raw({ type: 'application/json' }),
  require('./routes/payments')
);

app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','PATCH','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', {
  stream: { write: (msg) => logger.info(msg.trim()) },
}));

// Rate limiting
const generalLimiter = rateLimit({ windowMs: 15*60*1000, max: 300, standardHeaders: true, legacyHeaders: false });
const authLimiter    = rateLimit({ windowMs: 15*60*1000, max: 20,  message: { message: 'Too many login attempts' } });
const betLimiter     = rateLimit({ windowMs: 60*1000,    max: 120, message: { message: 'Betting too fast' } });

app.use('/api', generalLimiter);
app.use('/api/auth',  authLimiter);
app.use('/api/games', betLimiter);

app.get('/health', (_, res) => res.json({ status: 'ok', time: new Date().toISOString(), env: process.env.NODE_ENV }));

app.use('/api/auth',        require('./routes/auth'));
app.use('/api/games',       require('./routes/games'));
app.use('/api/wallet',      require('./routes/wallet'));
app.use('/api/promotions',  require('./routes/promotions'));
app.use('/api/leaderboard', require('./routes/leaderboard'));
app.use('/api/chat',        require('./routes/chat'));
app.use('/api/payments',    require('./routes/payments'));

// 404 + error handlers
app.use((req, res) => res.status(404).json({ message: `${req.method} ${req.originalUrl} not found` }));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  logger.error(err.message, { stack: err.stack, url: req.originalUrl, userId: req.user?.id });
  res.status(status).json({
    message: process.env.NODE_ENV === 'production' && status === 500 ? 'Internal server error' : err.message,
  });
});

// Socket.IO auth
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Auth required'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch { next(new Error('Invalid token')); }
});

io.on('connection', async (socket) => {
  try {
    const [rows] = await pool.query('SELECT id,username,avatar,is_banned FROM users WHERE id=?', [socket.userId]);
    if (!rows.length || rows[0].is_banned) return socket.disconnect(true);
    const user = rows[0];
    socket.join('general');

    socket.on('chat:send', async ({ message, room = 'general' }) => {
      if (!message?.trim() || message.length > 300) return;
      try {
        const [r] = await pool.query(
          'INSERT INTO chat_messages (user_id,username,avatar,message,room) VALUES (?,?,?,?,?)',
          [user.id, user.username, user.avatar, message.trim(), room]
        );
        const [saved] = await pool.query('SELECT * FROM chat_messages WHERE id=?', [r.insertId]);
        io.to(room).emit('chat:message', saved[0]);
      } catch (e) { logger.error('Chat error:', e); }
    });

    socket.on('bet:result', (data) => {
      socket.broadcast.emit('bet:feed', {
        username: user.username, avatar: user.avatar,
        msg: `${user.avatar} ${user.username} ${data.outcome==='win' ? `won $${parseFloat(data.payout||0).toFixed(2)} on ${data.game||'a game'}` : `played ${data.game||'a game'}`}`,
        ...data, time: new Date(),
      });
    });

    socket.on('error', (e) => logger.error('Socket error:', e));
  } catch (e) { logger.error('Socket connection error:', e); socket.disconnect(true); }
});

// Live feed for visitors
const tickers = ['🔥 BigWinner hit 250× on Crash','💎 ProGambler won $4,200 on Gates of Olympus','🎰 LuckyAce hit 50× on Mines','🏆 TopPlayer won $9,500 on Crazy Time','⚡ FlashKing cashed out 500× on Crash'];
setInterval(() => io.emit('bet:feed', { msg: tickers[Math.floor(Math.random()*tickers.length)], time: new Date() }), 5000);

// Graceful shutdown
const shutdown = async (sig) => {
  logger.info(`${sig} — shutting down`);
  server.close(async () => {
    await pool.end().catch(()=>{});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000);
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('uncaughtException',  (e) => { logger.error('Uncaught:', e); process.exit(1); });
process.on('unhandledRejection', (e) => logger.error('Unhandled rejection:', e));

const PORT = parseInt(process.env.PORT) || 5000;
connectDB().then(() => {
  server.listen(PORT, '0.0.0.0', () =>
    logger.info(`🚀 LuxStake backend on port ${PORT} [${process.env.NODE_ENV||'development'}]`)
  );
}).catch(e => { logger.error('DB connection failed:', e); process.exit(1); });

module.exports = { app, io };
