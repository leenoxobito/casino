# 🎰 LuxStake Casino — Full Stack Web App

A full-stack casino platform replica inspired by Stake.com and Goodwin Casino.
Built with React + Node.js + Express + MySQL + Socket.IO.

---

## 🗂 Project Structure

```
casino-app/
├── frontend/                  # React app (port 3000)
│   └── src/
│       ├── pages/             # Home, Lobby, GamePage, Wallet, Promotions, Leaderboard, Chat, Profile
│       ├── components/
│       │   ├── layout/        # Header, Sidebar
│       │   ├── ui/            # AuthModal
│       │   ├── game/          # GameCard
│       │   └── chat/          # LiveChat
│       ├── context/           # AuthContext, SocketContext
│       └── api.js             # Axios instance
├── backend/                   # Express API (port 5000)
│   ├── server.js              # Entry + Socket.IO
│   ├── routes/                # auth, games, wallet, promotions, leaderboard, chat
│   ├── controllers/           # Business logic
│   ├── middleware/            # JWT auth
│   └── db/
│       ├── connection.js      # MySQL pool
│       └── schema.sql         # Tables + seed data
└── docker-compose.yml
```

---

## ⚡ Features

| Feature           | Details                                              |
|-------------------|------------------------------------------------------|
| Auth              | JWT register/login, bcrypt, $1000 welcome bonus      |
| Game Lobby        | Slots, Live Casino, Originals, Sports, Table tabs    |
| Provably Fair RNG | Crash, Dice, Mines, Plinko, Slots engine in backend  |
| Wallet            | Deposit, withdraw, transaction history, stats        |
| Promotions        | Promo codes, deposit match, cashback, free spins     |
| Leaderboard       | Daily/weekly/monthly/all-time rankings               |
| Live Chat         | Socket.IO real-time chat, persisted to MySQL         |
| Bet Feed          | Live ticker of wins across the platform              |
| Profile           | Avatar, stats, VIP progress bar                      |

---

## 🚀 Quick Start (Manual)

### 1. MySQL

```bash
mysql -u root -p
source backend/db/schema.sql
```

### 2. Backend

```bash
cd backend
npm install
# Edit .env — set DB_PASSWORD, JWT_SECRET
npm run dev
# → http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm start
# → http://localhost:3000
```

---

## 🐳 Docker (Recommended)

```bash
# From project root
docker-compose up --build

# Frontend → http://localhost:3000
# Backend  → http://localhost:5000
# MySQL    → localhost:3306
```

---

## 🔌 API Endpoints

### Auth
| Method | Route            | Auth | Description         |
|--------|------------------|------|---------------------|
| POST   | /api/auth/register | ❌ | Register + $1000 bonus |
| POST   | /api/auth/login    | ❌ | Login, get JWT      |
| GET    | /api/auth/me       | ✅ | Get current user    |

### Games
| Method | Route                  | Auth | Description         |
|--------|------------------------|------|---------------------|
| GET    | /api/games             | ❌ | List all games      |
| GET    | /api/games/:slug       | ❌ | Get single game     |
| POST   | /api/games/:slug/play  | ✅ | Place bet (RNG)     |

### Wallet
| Method | Route                      | Auth | Description         |
|--------|----------------------------|------|---------------------|
| GET    | /api/wallet/balance        | ✅ | Get balance         |
| GET    | /api/wallet/transactions   | ✅ | Transaction history |
| GET    | /api/wallet/stats          | ✅ | P&L stats           |
| POST   | /api/wallet/deposit        | ✅ | Deposit funds       |
| POST   | /api/wallet/withdraw       | ✅ | Withdraw funds      |

### Promotions
| Method | Route                   | Auth | Description         |
|--------|-------------------------|------|---------------------|
| GET    | /api/promotions         | ❌ | List promotions     |
| POST   | /api/promotions/claim   | ✅ | Claim promo code    |

### Leaderboard
| Method | Route                      | Auth | Description         |
|--------|----------------------------|------|---------------------|
| GET    | /api/leaderboard           | ❌ | Get rankings        |
| GET    | /api/leaderboard/my-rank   | ✅ | Get my rank         |

### Chat (Socket.IO)
| Event        | Direction      | Description         |
|--------------|----------------|---------------------|
| chat:send    | Client → Server | Send message        |
| chat:message | Server → Client | Receive message     |
| bet:feed     | Server → Client | Live bet ticker     |

---

## 🛠 Tech Stack

- **Frontend**: React 18, React Router v6, Framer Motion, Axios, Socket.IO Client, Lucide Icons, React Hot Toast
- **Backend**: Node.js, Express, Socket.IO, JWT, bcryptjs, mysql2
- **Database**: MySQL 8 with full relational schema
- **DevOps**: Docker, Docker Compose, nodemon

---

## ⚠️ Disclaimer

This is a portfolio/learning project. No real money is involved. Do not deploy with real payment processing without proper licensing and compliance.
