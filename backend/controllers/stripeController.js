const Stripe = require('stripe');
const { pool } = require('../db/connection');
const { v4: uuidv4 } = require('uuid');

const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// ── POST /api/payments/stripe/create-intent ──────────────────
// Creates a Stripe PaymentIntent and returns client_secret to frontend
const createPaymentIntent = async (req, res) => {
  const { amount } = req.body;
  const userId = req.user.id;

  if (!amount || amount < 10 || amount > 10000)
    return res.status(400).json({ message: 'Amount must be between $10 and $10,000' });

  try {
    // Create Stripe PaymentIntent
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe uses cents
      currency: 'usd',
      metadata: {
        user_id: String(userId),
        username: req.user.username,
        platform: 'luxstake',
      },
      description: `LuxStake deposit for ${req.user.username}`,
    });

    // Record pending payment in DB
    const [result] = await pool.query(
      `INSERT INTO payments
         (user_id, type, gateway, gateway_ref, gateway_status, amount_usd, status, credited)
       VALUES (?, 'deposit', 'stripe', ?, 'requires_payment_method', ?, 'pending', FALSE)`,
      [userId, intent.id, amount]
    );

    res.json({
      clientSecret: intent.client_secret,
      paymentId: result.insertId,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (err) {
    console.error('Stripe create intent error:', err);
    res.status(500).json({ message: err.message || 'Failed to create payment' });
  }
};

// ── POST /api/payments/stripe/webhook ───────────────────────
// Stripe calls this after payment succeeds/fails
// MUST use raw body — do NOT parse as JSON before this handler
const stripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,                          // raw buffer
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Stripe webhook signature failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  console.log(`🔔 Stripe webhook: ${event.type}`);

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    await handleStripeSuccess(intent);
  }

  if (event.type === 'payment_intent.payment_failed') {
    const intent = event.data.object;
    await handleStripeFailure(intent);
  }

  res.json({ received: true });
};

// Credit user balance after confirmed Stripe payment
async function handleStripeSuccess(intent) {
  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    // Find the payment record
    const [payments] = await conn.query(
      'SELECT * FROM payments WHERE gateway_ref = ? AND gateway = "stripe"',
      [intent.id]
    );

    if (!payments.length) {
      console.error('Payment not found for intent:', intent.id);
      await conn.rollback();
      return;
    }

    const payment = payments[0];

    // Prevent double-crediting
    if (payment.credited) {
      console.log('Already credited, skipping:', intent.id);
      await conn.rollback();
      return;
    }

    const amountUsd = intent.amount / 100; // convert cents back to dollars
    const userId = payment.user_id;

    // Update payment record
    await conn.query(
      `UPDATE payments
       SET status='completed', gateway_status='succeeded', credited=TRUE, completed_at=NOW(),
           metadata=?
       WHERE id=?`,
      [JSON.stringify({ stripe_intent: intent.id, amount_received: intent.amount_received }), payment.id]
    );

    // Credit user balance
    await conn.query(
      'UPDATE users SET balance = balance + ? WHERE id = ?',
      [amountUsd, userId]
    );

    // Get new balance
    const [userRows] = await conn.query('SELECT balance FROM users WHERE id = ?', [userId]);
    const newBalance = userRows[0].balance;

    // Log transaction
    await conn.query(
      `INSERT INTO transactions
         (user_id, type, amount, balance_after, status, ref, notes)
       VALUES (?, 'deposit', ?, ?, 'completed', ?, ?)`,
      [userId, amountUsd, newBalance, uuidv4(), `Stripe card deposit — ${intent.id}`]
    );

    await conn.commit();
    console.log(`✅ Credited $${amountUsd} to user ${userId}`);
  } catch (err) {
    await conn.rollback();
    console.error('handleStripeSuccess error:', err);
  } finally {
    conn.release();
  }
}

async function handleStripeFailure(intent) {
  await pool.query(
    `UPDATE payments
     SET status='failed', gateway_status=?, failure_reason=?
     WHERE gateway_ref=? AND gateway='stripe'`,
    [
      intent.status,
      intent.last_payment_error?.message || 'Payment failed',
      intent.id,
    ]
  );
  console.log(`❌ Stripe payment failed: ${intent.id}`);
}

// ── GET /api/payments/stripe/status/:paymentIntentId ─────────
const getPaymentStatus = async (req, res) => {
  try {
    const intent = await stripe.paymentIntents.retrieve(req.params.id);
    const [rows] = await pool.query(
      'SELECT * FROM payments WHERE gateway_ref = ?', [intent.id]
    );
    res.json({
      stripeStatus: intent.status,
      payment: rows[0] || null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createPaymentIntent, stripeWebhook, getPaymentStatus };
