# 🚀 LuxStake Casino — Deployment Guide

## Prerequisites
- Ubuntu 22.04/24.04 VPS (min 2GB RAM, 2 vCPU)
- Domain pointed to your server's IP
- Git installed on server

---

## Step 1 — Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose
sudo apt install -y docker-compose-plugin

# Install Certbot (SSL)
sudo apt install -y certbot

# Verify
docker --version
docker compose version
```

---

## Step 2 — Clone & Configure

```bash
# Clone your repo
git clone https://github.com/YOURUSER/casino-app.git /var/www/casino
cd /var/www/casino

# Create .env from template
cp .env.production .env
nano .env   # fill in ALL values
```

**Generate a secure JWT_SECRET:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Set your domain in nginx.conf:**
```bash
nano nginx/nginx.conf
# Replace YOUR_DOMAIN_HERE with your actual domain (2 places)
```

---

## Step 3 — SSL Certificate

```bash
# Get free SSL cert (replace with your domain)
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Create nginx/ssl directory and link certs
mkdir -p nginx/ssl
```

> The nginx config already reads from `/etc/letsencrypt` via Docker volume mount.

---

## Step 4 — Build & Deploy

```bash
cd /var/www/casino

# Build and start everything
docker compose up -d --build

# Check all services are running
docker compose ps

# View logs
docker compose logs -f backend
docker compose logs -f mysql
```

---

## Step 5 — Verify Deployment

```bash
# Health check
curl https://yourdomain.com/health

# Should return: {"status":"ok","env":"production"}
```

---

## Step 6 — Make Yourself Admin

```bash
# Connect to MySQL container
docker compose exec mysql mysql -u casino_user -p casino_db

# Inside MySQL:
UPDATE users SET role='admin' WHERE email='your@email.com';
exit
```

Then visit `https://yourdomain.com/admin`

---

## Step 7 — Set Up Stripe Webhook

1. Go to https://dashboard.stripe.com/webhooks
2. Add endpoint: `https://yourdomain.com/api/payments/stripe/webhook`
3. Select events: `payment_intent.succeeded`, `payment_intent.payment_failed`
4. Copy signing secret → add to `.env` as `STRIPE_WEBHOOK_SECRET`
5. Restart backend: `docker compose restart backend`

---

## Step 8 — NOWPayments IPN

1. Go to https://nowpayments.io → Store Settings → IPN
2. Set callback URL: `https://yourdomain.com/api/payments/crypto/webhook`
3. Set IPN secret → add to `.env` as `NOWPAYMENTS_IPN_SECRET`

---

## Useful Commands

```bash
# View all logs
docker compose logs -f

# Restart a service
docker compose restart backend

# Stop everything
docker compose down

# Stop and remove volumes (DELETES ALL DATA)
docker compose down -v

# Update after code change
git pull
docker compose up -d --build backend frontend

# MySQL shell
docker compose exec mysql mysql -u casino_user -p casino_db

# Backend shell
docker compose exec backend sh

# Check disk usage
docker system df
```

---

## SSL Auto-Renewal

```bash
# Add to crontab for auto-renewal
sudo crontab -e
# Add this line:
0 0 * * * certbot renew --quiet && docker compose restart nginx
```

---

## Environment Variables Reference

| Variable | Description |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | Backend port (5000) |
| `CLIENT_URL` | Your frontend URL |
| `SERVER_URL` | Your backend URL |
| `DB_ROOT_PASSWORD` | MySQL root password |
| `DB_USER` | MySQL app user |
| `DB_PASSWORD` | MySQL app password |
| `DB_NAME` | Database name (`casino_db`) |
| `JWT_SECRET` | 64-char random hex string |
| `STRIPE_SECRET_KEY` | From Stripe dashboard |
| `STRIPE_WEBHOOK_SECRET` | From Stripe webhook setup |
| `STRIPE_PUBLISHABLE_KEY` | From Stripe dashboard |
| `NOWPAYMENTS_API_KEY` | From NOWPayments dashboard |
| `NOWPAYMENTS_IPN_SECRET` | Your chosen IPN secret |

---

## Architecture Overview

```
Internet
   ↓ HTTPS:443
nginx (reverse proxy + SSL termination)
   ├─→ frontend:80  (React, served by nginx)
   ├─→ backend:5000 /api/* (Express API)
   └─→ backend:5000 /socket.io/* (WebSocket)
         ↓
      mysql:3306 (only accessible internally)
```

---

## Security Checklist

- [ ] `.env` file not in git (check `.gitignore`)
- [ ] Strong `DB_PASSWORD` (16+ chars, mixed)
- [ ] Strong `JWT_SECRET` (64 hex chars)
- [ ] SSL certificate installed
- [ ] MySQL only on `127.0.0.1` (not public)
- [ ] Nginx rate limiting active
- [ ] Stripe webhook signature verified
- [ ] NOWPayments IPN signature verified
- [ ] Admin user set up
- [ ] `NODE_ENV=production`
