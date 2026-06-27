const mysql = require('mysql2/promise');
const logger = require('../config/logger');
require('dotenv').config();

const pool = mysql.createPool({
  host:             process.env.DB_HOST,
  port:             parseInt(process.env.DB_PORT) || 3306,
  user:             process.env.DB_USER,
  password:         process.env.DB_PASSWORD,
  database:         process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit:  20,
  queueLimit:       0,
  enableKeepAlive:  true,
  keepAliveInitialDelay: 0,
  timezone:         '+00:00',
  charset:          'utf8mb4',
});

const connectDB = async () => {
  const conn = await pool.getConnection();
  logger.info(`✅ MySQL connected: ${process.env.DB_HOST}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME}`);
  conn.release();
};

module.exports = { pool, connectDB };
