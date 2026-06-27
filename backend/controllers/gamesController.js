const { pool } = require('../db/connection');
const { v4: uuidv4 } = require('uuid');

// GET /api/games
const getAllGames = async (req, res) => {
  const { category, search } = req.query;
  let sql = 'SELECT * FROM games WHERE is_active = TRUE';
  const params = [];
  if (category && category !== 'all') { sql += ' AND category = ?'; params.push(category); }
  if (search) { sql += ' AND name LIKE ?'; params.push(`%${search}%`); }
  sql += ' ORDER BY is_popular DESC, name ASC';
  try {
    const [rows] = await pool.query(sql, params);
    res.json({ games: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/games/:slug
const getGame = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM games WHERE slug = ? AND is_active = TRUE', [req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ message: 'Game not found' });
    res.json({ game: rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/games/:slug/play
const playGame = async (req, res) => {
  const { bet_amount } = req.body;
  const userId = req.user.id;

  if (!bet_amount || bet_amount <= 0)
    return res.status(400).json({ message: 'Invalid bet amount' });

  try {
    // Find game — allow slug variants to map to base game
    const [gameRows] = await pool.query(
      'SELECT * FROM games WHERE slug = ? AND is_active = TRUE', [req.params.slug]
    );

    let game = gameRows[0];

    // Fallback: find by category if specific variant not found
    if (!game) {
      const [fallback] = await pool.query(
        'SELECT * FROM games WHERE is_active = TRUE LIMIT 1'
      );
      game = fallback[0];
    }
    if (!game) return res.status(404).json({ message: 'Game not found' });

    const betAmt = parseFloat(bet_amount);
    if (betAmt < game.min_bet || betAmt > game.max_bet)
      return res.status(400).json({
        message: `Bet must be between $${game.min_bet} and $${game.max_bet}`
      });

    const [userRows] = await pool.query(
      'SELECT balance FROM users WHERE id = ?', [userId]
    );
    if (userRows[0].balance < betAmt)
      return res.status(400).json({ message: 'Insufficient balance' });

    // Resolve the game
    const result = resolveGame(game, betAmt, req.params.slug);
    const { multiplier, payout, outcome, gameData } = result;
    const profit = payout - betAmt;

    // Atomic DB update
    const conn = await pool.getConnection();
    await conn.beginTransaction();
    try {
      await conn.query(
        `UPDATE users
         SET balance = balance - ? + ?,
             total_wagered = total_wagered + ?,
             total_won = total_won + ?
         WHERE id = ?`,
        [betAmt, payout, betAmt, payout, userId]
      );
      const [updated] = await conn.query(
        'SELECT balance FROM users WHERE id = ?', [userId]
      );
      const newBalance = updated[0].balance;

      await conn.query(
        `INSERT INTO bets
           (user_id, game_id, bet_amount, multiplier, payout, profit, outcome, game_data)
         VALUES (?,?,?,?,?,?,?,?)`,
        [userId, game.id, betAmt, multiplier, payout, profit, outcome, JSON.stringify(gameData)]
      );

      await conn.query(
        `INSERT INTO transactions
           (user_id, type, amount, balance_after, status, ref, notes)
         VALUES (?,?,?,?,?,?,?)`,
        [userId, 'bet', betAmt, newBalance, 'completed', uuidv4(), `Bet on ${game.name}`]
      );

      if (payout > 0) {
        await conn.query(
          `INSERT INTO transactions
             (user_id, type, amount, balance_after, status, ref, notes)
           VALUES (?,?,?,?,?,?,?)`,
          [userId, 'win', payout, newBalance, 'completed', uuidv4(), `Win on ${game.name}`]
        );
      }

      await conn.commit();
      res.json({ outcome, multiplier, payout, profit, newBalance, gameData });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── Master game resolver ───────────────────────────────────────
function resolveGame(game, bet, slug) {
  const rtp  = game.rtp / 100;
  const rng  = Math.random();

  // ── Crash / Rocket ────────────────────────────────────────
  if (['crash','rocket-crash'].includes(slug)) {
    const houseEdge = 1 - rtp;
    const crashPoint = Math.max(1.00,
      parseFloat((1 / (rng * (1 - houseEdge))).toFixed(2))
    );
    const cashedOut = rng > 0.35
      ? parseFloat((1 + Math.random() * (crashPoint - 1)).toFixed(2))
      : null;
    const multiplier = cashedOut || 0;
    return {
      multiplier,
      payout: multiplier > 0 ? parseFloat((bet * multiplier).toFixed(2)) : 0,
      outcome: multiplier > 0 ? 'win' : 'loss',
      gameData: { crashPoint, cashedOut }
    };
  }

  // ── Dice / Hi-Lo Dice / Over-Under ────────────────────────
  if (['dice','hi-lo-dice','over-under-dice','dice-duel'].includes(slug)) {
    const roll   = parseFloat((Math.random() * 100).toFixed(2));
    const target = 50;
    const win    = roll < target;
    return {
      multiplier: win ? 1.98 : 0,
      payout: win ? parseFloat((bet * 1.98).toFixed(2)) : 0,
      outcome: win ? 'win' : 'loss',
      gameData: { roll, target, mode: 'under' }
    };
  }

  // ── Plinko ────────────────────────────────────────────────
  if (slug === 'plinko') {
    const mults = [0.2,0.5,1,1.5,2,3,5,10,3,2,1.5,1,0.5,0.2];
    const idx   = Math.floor(Math.random() * mults.length);
    const m     = mults[idx];
    return {
      multiplier: m,
      payout: parseFloat((bet * m).toFixed(2)),
      outcome: m >= 1 ? 'win' : 'loss',
      gameData: { slot: idx, multiplier: m }
    };
  }

  // ── Mines ─────────────────────────────────────────────────
  if (['mines','treasure-hunt','treasure-box'].includes(slug)) {
    const mines = 3;
    const hit   = Math.random() < mines / (25 - mines);
    const m     = hit ? 0 : parseFloat((1.2 + Math.random() * 2).toFixed(2));
    return {
      multiplier: m,
      payout: hit ? 0 : parseFloat((bet * m).toFixed(2)),
      outcome: hit ? 'loss' : 'win',
      gameData: { hit, mines }
    };
  }

  // ── Limbo / Hi-Lo ─────────────────────────────────────────
  if (['limbo','hi-lo'].includes(slug)) {
    const target = 2;
    const result = parseFloat((1 + Math.random() * 20).toFixed(2));
    const win    = result >= target;
    return {
      multiplier: win ? target : 0,
      payout: win ? parseFloat((bet * target).toFixed(2)) : 0,
      outcome: win ? 'win' : 'loss',
      gameData: { result, target }
    };
  }

  // ── Coin Flip / Color Prediction ──────────────────────────
  if (['coin-flip','color-prediction','cash-drop','lucky-ball'].includes(slug)) {
    const win = Math.random() < 0.49;
    return {
      multiplier: win ? 1.96 : 0,
      payout: win ? parseFloat((bet * 1.96).toFixed(2)) : 0,
      outcome: win ? 'win' : 'loss',
      gameData: { landed: win ? 'heads' : 'tails' }
    };
  }

  // ── Keno / Bingo / Lucky Number ───────────────────────────
  if (['keno','bingo','lucky-number','number-prediction'].includes(slug)) {
    const hits = Math.floor(Math.random() * 5);
    const win  = hits >= 3;
    const m    = hits >= 5 ? 10 : hits >= 4 ? 4 : hits >= 3 ? 2 : 0;
    return {
      multiplier: m,
      payout: win ? parseFloat((bet * m).toFixed(2)) : 0,
      outcome: win ? 'win' : 'loss',
      gameData: { hits }
    };
  }

  // ── Wheel games ───────────────────────────────────────────
  if (['money-wheel','lucky-wheel','big-wheel','fortune-wheel','spin-and-win','wheel-of-fortune','spin-race'].includes(slug)) {
    const segments = [1,2,5,1,10,2,1,5,2,1,20,2,1,5,2,1,50,2,1,5];
    const idx = Math.floor(Math.random() * segments.length);
    const m   = segments[idx];
    return {
      multiplier: m,
      payout: parseFloat((bet * m).toFixed(2)),
      outcome: m > 1 ? 'win' : 'loss',
      gameData: { segment: idx, multiplier: m }
    };
  }

  // ── Sic Bo ────────────────────────────────────────────────
  if (['sic-bo','super-sic-bo'].includes(slug)) {
    const dice  = [1,2,3].map(() => Math.ceil(Math.random() * 6));
    const total = dice.reduce((a,b) => a + b, 0);
    const win   = total >= 11;   // "big" bet
    return {
      multiplier: win ? 1.96 : 0,
      payout: win ? parseFloat((bet * 1.96).toFixed(2)) : 0,
      outcome: win ? 'win' : 'loss',
      gameData: { dice, total }
    };
  }

  // ── Blackjack (all variants) ──────────────────────────────
  if (game.category === 'table' && slug.includes('blackjack') || ['spanish-21','pontoon','double-exposure-bj','multihand-blackjack'].includes(slug)) {
    const win = Math.random() < 0.425;
    const bj  = win && Math.random() < 0.048;
    const m   = bj ? 2.5 : win ? 2 : Math.random() < 0.08 ? 1 : 0;
    return {
      multiplier: m,
      payout: parseFloat((bet * m).toFixed(2)),
      outcome: m > 0 ? 'win' : 'loss',
      gameData: { blackjack: bj }
    };
  }

  // ── Roulette (all variants) ───────────────────────────────
  if (slug.includes('roulette')) {
    const num    = Math.floor(Math.random() * (slug === 'roulette-american' ? 38 : 37));
    const redNums = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
    const win    = redNums.includes(num);
    return {
      multiplier: win ? 2 : 0,
      payout: win ? parseFloat((bet * 2).toFixed(2)) : 0,
      outcome: win ? 'win' : 'loss',
      gameData: { number: num }
    };
  }

  // ── Baccarat (all variants) ───────────────────────────────
  if (['punto-banco','mini-baccarat','baccarat-no-commission','speed-baccarat','baccarat-squeeze'].includes(slug)) {
    const roll = Math.random();
    const win  = roll < 0.458;
    const tie  = !win && roll < 0.458 + 0.095;
    const m    = win ? 2 : tie ? 8 : 0;
    return {
      multiplier: m,
      payout: parseFloat((bet * m).toFixed(2)),
      outcome: m > 0 ? 'win' : 'loss',
      gameData: { winner: win ? 'player' : tie ? 'tie' : 'banker' }
    };
  }

  // ── Poker / Video Poker (all variants) ────────────────────
  if (['video-poker-jacks','deuces-wild','joker-poker','casino-holdem',
       'texas-holdem-ai','three-card-poker','caribbean-stud',
       'ultimate-texas-holdem','pai-gow-poker','let-it-ride'].includes(slug)) {
    const roll = Math.random();
    let m = 0;
    if      (roll < 0.004) m = 800;  // Royal flush
    else if (roll < 0.012) m = 50;   // Straight flush
    else if (roll < 0.036) m = 25;   // Four of a kind
    else if (roll < 0.085) m = 9;    // Full house
    else if (roll < 0.149) m = 6;    // Flush
    else if (roll < 0.233) m = 4;    // Straight
    else if (roll < 0.352) m = 3;    // Three of a kind
    else if (roll < 0.482) m = 2;    // Two pair
    else if (roll < 0.542) m = 1;    // Jacks or better
    return {
      multiplier: m,
      payout: parseFloat((bet * m).toFixed(2)),
      outcome: m > 0 ? 'win' : 'loss',
      gameData: { handRank: m > 0 ? 'Winning Hand' : 'No Win' }
    };
  }

  // ── Default: Slots / everything else (RTP-weighted) ───────
  const houseEdge = 1 - rtp;
  let m = 0;
  const r = Math.random();
  if      (r < houseEdge * 0.5) m = 0;
  else if (r < 0.58) m = parseFloat((0.5 + Math.random() * 1.5).toFixed(2));
  else if (r < 0.78) m = parseFloat((2   + Math.random() * 3).toFixed(2));
  else if (r < 0.92) m = parseFloat((5   + Math.random() * 10).toFixed(2));
  else if (r < 0.98) m = parseFloat((20  + Math.random() * 80).toFixed(2));
  else               m = parseFloat((100 + Math.random() * 900).toFixed(2));

  return {
    multiplier: m,
    payout: parseFloat((bet * m).toFixed(2)),
    outcome: m === 0 ? 'loss' : 'win',
    gameData: { multiplier: m }
  };
}

module.exports = { getAllGames, getGame, playGame };
