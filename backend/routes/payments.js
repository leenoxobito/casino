const router = require('express').Router();
const express = require('express');
const { protect, adminOnly } = require('../middleware/auth');
const { createPaymentIntent, stripeWebhook, getPaymentStatus } = require('../controllers/stripeController');
const { createCryptoPayment, cryptoWebhook, getCryptoStatus, getMinAmount } = require('../controllers/cryptoController');
const {
  requestWithdrawal, getMyWithdrawals, getPaymentHistory,
  adminGetWithdrawals, adminApprove, adminReject,
} = require('../controllers/withdrawalController');

// ── Stripe ────────────────────────────────────────────────────
// Webhook MUST use raw body — mounted before express.json() in server.js
router.post(
  '/stripe/webhook',
  express.raw({ type: 'application/json' }),
  stripeWebhook
);
router.post('/stripe/create-intent',    protect, createPaymentIntent);
router.get('/stripe/status/:id',        protect, getPaymentStatus);

// ── Crypto (NOWPayments) ──────────────────────────────────────
router.post('/crypto/create',           protect, createCryptoPayment);
router.post('/crypto/webhook',          cryptoWebhook);   // called by NOWPayments, no auth
router.get('/crypto/status/:id',        protect, getCryptoStatus);
router.get('/crypto/min-amount/:currency', getMinAmount);

// ── Withdrawals ───────────────────────────────────────────────
router.post('/withdraw/request',        protect, requestWithdrawal);
router.get('/withdraw/my-requests',     protect, getMyWithdrawals);
router.get('/history',                  protect, getPaymentHistory);

// ── Admin ─────────────────────────────────────────────────────
router.get('/admin/withdrawals',        protect, adminOnly, adminGetWithdrawals);
router.post('/admin/withdrawals/:id/approve', protect, adminOnly, adminApprove);
router.post('/admin/withdrawals/:id/reject',  protect, adminOnly, adminReject);

module.exports = router;
