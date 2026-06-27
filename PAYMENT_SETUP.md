# 💳 Payment Gateway Setup Guide

## Step 1 — Stripe (Card Payments)

### Get API Keys
1. Go to https://dashboard.stripe.com/register → create account
2. On the dashboard go to **Developers → API Keys**
3. Copy your **Publishable key** (`pk_test_...`) and **Secret key** (`sk_test_...`)

### Set up Webhook
1. In Stripe dashboard go to **Developers → Webhooks**
2. Click **Add endpoint**
3. Endpoint URL: `https://yourdomain.com/api/payments/stripe/webhook`
4. Select events:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
5. Copy the **Signing secret** (`whsec_...`)

### For local testing (Stripe CLI)
```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe listen --forward-to localhost:5000/api/payments/stripe/webhook
# Copy the webhook secret it gives you
```

### Add to backend/.env
```env
STRIPE_SECRET_KEY=sk_test_YOUR_KEY_HERE
STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET
STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE
```

---

## Step 2 — NOWPayments (Crypto)

### Get API Key
1. Go to https://nowpayments.io → create account
2. Go to **Store Settings → API Keys**
3. Create a new API key → copy it

### Set IPN Secret
1. In NOWPayments dashboard go to **Store Settings → IPN Settings**
2. Set IPN Callback URL: `https://yourdomain.com/api/payments/crypto/webhook`
3. Set an IPN Secret (make up any strong string)

### Add to backend/.env
```env
NOWPAYMENTS_API_KEY=YOUR_NOWPAYMENTS_API_KEY
NOWPAYMENTS_IPN_SECRET=YOUR_IPN_SECRET
SERVER_URL=https://yourdomain.com
```

---

## Step 3 — Run the DB migration
```sql
-- In MySQL Workbench or CMD:
mysql -u root -p casino_db < backend/db/payments_migration.sql
```

---

## Step 4 — Install dependencies
```bash
# Backend
cd backend && npm install stripe

# Frontend
cd frontend && npm install @stripe/stripe-js @stripe/react-stripe-js
```

---

## Step 5 — Test cards (Stripe test mode)
| Card Number          | Result             |
|----------------------|--------------------|
| 4242 4242 4242 4242  | ✅ Success          |
| 4000 0025 0000 3155  | 🔐 3D Secure        |
| 4000 0000 0000 9995  | ❌ Declined         |
| Any future date, any CVV |               |

---

## How the payment flow works

### Deposit (Card)
```
User selects amount + Stripe
  → Backend creates PaymentIntent (no money moved yet)
  → Frontend shows Stripe's secure card form
  → User enters card details (Stripe handles it, we never see card data)
  → Stripe charges the card
  → Stripe sends webhook to /api/payments/stripe/webhook
  → Backend verifies webhook signature
  → Backend credits user balance ← ONLY happens here
```

### Deposit (Crypto)
```
User selects amount + BTC/ETH/USDT
  → Backend calls NOWPayments API → gets deposit address
  → User sees QR code + address to send to
  → User sends crypto
  → NOWPayments detects payment → sends IPN to /api/payments/crypto/webhook
  → Backend verifies HMAC signature
  → Backend credits user balance ← ONLY happens here
  → Frontend polls every 15s and shows confirmation
```

### Withdrawal
```
User selects amount + method + enters destination
  → Backend deducts balance immediately (holds funds)
  → Creates withdrawal_request record (status: pending)
  → Admin sees it in /admin panel
  → Admin reviews → clicks Approve or Reject
  → If approved: admin manually sends crypto/bank transfer
  → If rejected: funds automatically returned to user
```

---

## Admin Panel
- URL: `https://yourdomain.com/admin`
- Only accessible to users with `role = 'admin'`
- To make yourself admin:
```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```
