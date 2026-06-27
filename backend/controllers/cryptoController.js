const https = require('https');
const crypto = require('crypto');
const { pool } = require('../db/connection');
const { v4: uuidv4 } = require('uuid');

const NP_API_KEY = process.env.NOWPAYMENTS_API_KEY;
const NP_IPN_SECRET = process.env.NOWPAYMENTS_IPN_SECRET;
const NP_BASE = 'https://api.nowpayments.io/v1';

// Simple HTTPS helper
function npRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.nowpayments.io',
      path: `/v1${path}`,
      method,
      headers: {
        'x-api-key': NP_API_KEY,
        'Content-Type': 'application/json',
      },
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve(data); }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ── POST /api/payments/crypto/create ────────────────────────
const createCryptoPayment = async (req, res) => {
  const { amount, currency } = req.body; // currency = 'btc', 'eth', 'usdttrc20'
  const userId = req.user.id;

  if (!amount || amount < 10)
    return res.status(400).json({ message: 'Minimum deposit is $10' });

  const allowedCurrencies = ['btc', 'eth', 'usdttrc20', 'usdterc20', 'ltc', 'bnb'];
  if (!allowedCurrencies.includes(currency?.toLowerCase()))
    return res.status(400).json({ message: 'Unsupported currency' });

  try {
    // Create payment with NOWPayments
    const npPayment = await npRequest('POST', '/payment', {
      price_amount: amount,
      price_currency: 'usd',
      pay_currency: currency.toLowerCase(),
      order_id: `LST-${userId}-${Date.now()}`,
      order_description: `LuxStake deposit for user ${userId}`,
      ipn_callback_url: `${process.env.SERVER_URL || 'https://yourdomain.com'}/api/payments/crypto/webhook`,
    });

    if (npPayment.statusCode >= 400 || npPayment.message) {
      throw new Error(npPayment.message || 'NOWPayments API error');
    }

    // Save to DB
    const [result] = await pool.query(
      `INSERT INTO payments
         (user_id, type, gateway, gateway_ref, gateway_status, amount_usd,
          amount_crypto, crypto_currency, crypto_address, status, credited)
       VALUES (?, 'deposit', 'nowpayments', ?, ?, ?, ?, ?, ?, 'pending', FALSE)`,
      [
        userId,
        String(npPayment.payment_id),
        npPayment.payment_status,
        amount,
        npPayment.pay_amount,
        currency.toUpperCase(),
        npPayment.pay_address,
      ]
    );

    res.json({
      paymentId: result.insertId,
      npPaymentId: npPayment.payment_id,
      payAddress: npPayment.pay_address,
      payAmount: npPayment.pay_amount,
      payCurrency: currency.toUpperCase(),
      amountUsd: amount,
      expiresAt: npPayment.expiration_estimate_date,
    });
  } catch (err) {
    console.error('NOWPayments create error:', err);
    res.status(500).json({ message: err.message || 'Failed to create crypto payment' });
  }
};

// ── POST /api/payments/crypto/webhook ───────────────────────
// NOWPayments calls this (IPN) when payment status changes
const cryptoWebhook = async (req, res) => {
  // Verify IPN signature
  const receivedSig = req.headers['x-nowpayments-sig'];
  const sortedBody = JSON.stringify(
    Object.keys(req.body).sort().reduce((acc, key) => {
      acc[key] = req.body[key];
      return acc;
    }, {})
  );
  const expectedSig = crypto
    .createHmac('sha512', NP_IPN_SECRET)
    .update(sortedBody)
    .digest('hex');

  if (receivedSig !== expectedSig) {
    console.error('NOWPayments IPN signature mismatch');
    return res.status(401).json({ message: 'Invalid signature' });
  }

  const { payment_id, payment_status, actually_paid, pay_currency, price_amount } = req.body;
  console.log(`🔔 NOWPayments IPN: ${payment_id} → ${payment_status}`);

  // Update payment status
  await pool.query(
    `UPDATE payments SET gateway_status=?, metadata=? WHERE gateway_ref=? AND gateway='nowpayments'`,
    [payment_status, JSON.stringify(req.body), String(payment_id)]
  );

  // Only credit on confirmed/finished statuses
  const confirmedStatuses = ['finished', 'confirmed'];
  if (confirmedStatuses.includes(payment_status)) {
    await handleCryptoSuccess(String(payment_id), parseFloat(price_amount));
  }

  if (['failed', 'expired', 'refunded'].includes(payment_status)) {
    await pool.query(
      `UPDATE payments SET status='failed', failure_reason=?
       WHERE gateway_ref=? AND gateway='nowpayments'`,
      [payment_status, String(payment_id)]
    );
  }

  res.json({ status: 'ok' });
};

async function handleCryptoSuccess(npPaymentId, amountUsd) {
  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    const [payments] = await conn.query(
      'SELECT * FROM payments WHERE gateway_ref = ? AND gateway = "nowpayments" FOR UPDATE',
      [npPaymentId]
    );

    if (!payments.length || payments[0].credited) {
      await conn.rollback();
      return;
    }

    const payment = payments[0];
    const userId = payment.user_id;
    const amount = amountUsd || payment.amount_usd;

    await conn.query(
      `UPDATE payments SET status='completed', credited=TRUE, completed_at=NOW() WHERE id=?`,
      [payment.id]
    );

    await conn.query(
      'UPDATE users SET balance = balance + ? WHERE id = ?',
      [amount, userId]
    );

    const [userRows] = await conn.query('SELECT balance FROM users WHERE id = ?', [userId]);

    await conn.query(
      `INSERT INTO transactions (user_id, type, amount, balance_after, status, ref, notes)
       VALUES (?, 'deposit', ?, ?, 'completed', ?, ?)`,
      [userId, amount, userRows[0].balance, uuidv4(), `Crypto deposit (NOWPayments) — ${npPaymentId}`]
    );

    await conn.commit();
    console.log(`✅ Crypto deposit credited $${amount} to user ${userId}`);
  } catch (err) {
    await conn.rollback();
    console.error('handleCryptoSuccess error:', err);
  } finally {
    conn.release();
  }
}

// ── GET /api/payments/crypto/status/:npPaymentId ─────────────
const getCryptoStatus = async (req, res) => {
  try {
    const status = await npRequest('GET', `/payment/${req.params.id}`);
    const [rows] = await pool.query(
      'SELECT * FROM payments WHERE gateway_ref = ?', [String(req.params.id)]
    );
    res.json({ gatewayStatus: status, payment: rows[0] || null });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── GET /api/payments/crypto/min-amount/:currency ────────────
const getMinAmount = async (req, res) => {
  try {
    const data = await npRequest('GET', `/min-amount?currency_from=${req.params.currency}&currency_to=usd`);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createCryptoPayment, cryptoWebhook, getCryptoStatus, getMinAmount };
