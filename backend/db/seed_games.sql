USE casino_db;

-- Clear and re-seed all games
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE games;

SET FOREIGN_KEY_CHECKS = 1;
INSERT INTO games (slug, name, category, provider, rtp, min_bet, max_bet, is_popular, is_new) VALUES
-- ── SLOTS: Classic ──────────────────────────────────────────
('book-of-ra',            'Book of Ra',              'slots', 'Novomatic',      95.10, 0.10, 2000, FALSE, FALSE),
('book-of-dead',          'Book of Dead',            'slots', 'Play n GO',      96.21, 0.10, 5000, TRUE,  FALSE),
('starburst',             'Starburst',               'slots', 'NetEnt',         96.09, 0.10, 1000, TRUE,  FALSE),
('gonzos-quest',          'Gonzo''s Quest',           'slots', 'NetEnt',         95.97, 0.20, 2000, FALSE, FALSE),
('cleopatra',             'Cleopatra',               'slots', 'IGT',            95.02, 0.10, 1500, FALSE, FALSE),
('lucky-ladys-charm',     'Lucky Lady''s Charm',      'slots', 'Novomatic',      95.13, 0.10, 1000, FALSE, FALSE),
('fire-joker',            'Fire Joker',              'slots', 'Play n GO',      96.15, 0.10, 1000, FALSE, FALSE),
('double-diamond',        'Double Diamond',          'slots', 'IGT',            95.44, 0.10, 500,  FALSE, FALSE),
('triple-diamond',        'Triple Diamond',          'slots', 'IGT',            95.06, 0.10, 500,  FALSE, FALSE),
('hot-hot-fruit',         'Hot Hot Fruit',           'slots', 'Habanero',       97.04, 0.10, 1000, FALSE, FALSE),
-- ── SLOTS: Popular ──────────────────────────────────────────
('sweet-bonanza',         'Sweet Bonanza',           'slots', 'Pragmatic Play', 96.51, 0.20, 5000, TRUE,  FALSE),
('gates-of-olympus',      'Gates of Olympus',        'slots', 'Pragmatic Play', 96.50, 0.20, 5000, TRUE,  FALSE),
('big-bass-bonanza',      'Big Bass Bonanza',        'slots', 'Pragmatic Play', 96.71, 0.10, 4000, TRUE,  FALSE),
('wolf-gold',             'Wolf Gold',               'slots', 'Pragmatic Play', 96.01, 0.25, 5000, FALSE, FALSE),
('buffalo-king',          'Buffalo King',            'slots', 'Pragmatic Play', 96.06, 0.10, 5000, FALSE, FALSE),
('fruit-party',           'Fruit Party',             'slots', 'Pragmatic Play', 96.47, 0.20, 5000, FALSE, FALSE),
('aztec-gold',            'Aztec Gold',              'slots', 'Pragmatic Play', 96.52, 0.10, 2500, FALSE, FALSE),
('legacy-of-dead',        'Legacy of Dead',          'slots', 'Play n GO',      96.58, 0.10, 5000, FALSE, FALSE),
('jammin-jars',           'Jammin'' Jars',            'slots', 'Push Gaming',    96.83, 0.10, 5000, FALSE, FALSE),
('razor-shark',           'Razor Shark',             'slots', 'Push Gaming',    96.70, 0.10, 4000, FALSE, TRUE),
-- ── SLOTS: Megaways ─────────────────────────────────────────
('bonanza-megaways',      'Bonanza Megaways',        'slots', 'BTG',            96.00, 0.20, 5000, TRUE,  FALSE),
('extra-chilli-megaways', 'Extra Chilli Megaways',   'slots', 'BTG',            96.00, 0.10, 5000, FALSE, FALSE),
('buffalo-king-megaways', 'Buffalo King Megaways',   'slots', 'Pragmatic Play', 96.51, 0.20, 5000, FALSE, FALSE),
('great-rhino-megaways',  'Great Rhino Megaways',    'slots', 'Pragmatic Play', 96.58, 0.20, 5000, FALSE, FALSE),
('rainbow-riches-megaways','Rainbow Riches Megaways','slots', 'SG Digital',     95.00, 0.10, 2000, FALSE, FALSE),
-- ── SLOTS: High Volatility ──────────────────────────────────
('dead-or-alive-2',       'Dead or Alive 2',         'slots', 'NetEnt',         96.82, 0.09, 900,  FALSE, FALSE),
('money-train-3',         'Money Train 3',           'slots', 'Relax Gaming',   96.00, 0.10, 5000, FALSE, TRUE),
('wanted-dead-or-wild',   'Wanted Dead or a Wild',   'slots', 'Hacksaw',        96.38, 0.10, 5000, FALSE, FALSE),
('chaos-crew',            'Chaos Crew',              'slots', 'Hacksaw',        96.32, 0.10, 5000, FALSE, FALSE),
('mental',                'Mental',                  'slots', 'Nolimit City',   96.28, 0.20, 5000, FALSE, TRUE),
-- ── SLOTS: Mythology ────────────────────────────────────────
('zeus-vs-hades',         'Zeus vs Hades',           'slots', 'Pragmatic Play', 96.52, 0.20, 5000, FALSE, TRUE),
('rise-of-olympus',       'Rise of Olympus',         'slots', 'Play n GO',      96.26, 0.10, 5000, FALSE, FALSE),
('medusa',                'Medusa',                  'slots', 'NextGen',        95.83, 0.10, 2000, FALSE, FALSE),
('hercules',              'Hercules',                'slots', 'Pragmatic Play', 96.50, 0.20, 4000, FALSE, FALSE),
('poseidon',              'Poseidon',                'slots', 'Pragmatic Play', 96.47, 0.20, 4000, FALSE, FALSE),
-- ── SLOTS: Asian Theme ──────────────────────────────────────
('lucky-neko',            'Lucky Neko',              'slots', 'PG Soft',        96.74, 0.20, 4000, FALSE, FALSE),
('dragons-luck',          'Dragon''s Luck',           'slots', 'Red Tiger',      95.70, 0.10, 2000, FALSE, FALSE),
('panda-fortune',         'Panda Fortune',           'slots', 'Playtech',       96.05, 0.10, 2000, FALSE, FALSE),
('golden-dragon',         'Golden Dragon',           'slots', 'Microgaming',    95.93, 0.10, 1000, FALSE, FALSE),
('prosperity-lion',       'Prosperity Lion',         'slots', 'PG Soft',        96.71, 0.20, 4000, FALSE, FALSE),
-- ── SLOTS: Jackpot ──────────────────────────────────────────
('mega-moolah',           'Mega Moolah',             'slots', 'Microgaming',    88.12, 0.25, 6.25, FALSE, FALSE),
('divine-fortune',        'Divine Fortune',          'slots', 'NetEnt',         96.59, 0.20, 1800, FALSE, FALSE),
('hall-of-gods',          'Hall of Gods',            'slots', 'NetEnt',         95.68, 0.20, 2000, FALSE, FALSE),
('mega-fortune',          'Mega Fortune',            'slots', 'NetEnt',         96.60, 0.25, 3750, FALSE, FALSE),
('wowpot',                'WowPot',                  'slots', 'Microgaming',    92.07, 0.20, 3000, FALSE, FALSE),
-- ── BLACKJACK ───────────────────────────────────────────────
('blackjack-classic',     'Classic Blackjack',       'table', 'LuxStake',       99.50, 1.00, 5000, FALSE, FALSE),
('blackjack-european',    'European Blackjack',      'table', 'LuxStake',       99.60, 1.00, 5000, FALSE, FALSE),
('blackjack-atlantic',    'Atlantic City Blackjack', 'table', 'LuxStake',       99.65, 1.00, 5000, FALSE, FALSE),
('blackjack-vegas',       'Vegas Strip Blackjack',   'table', 'LuxStake',       99.65, 1.00, 5000, FALSE, FALSE),
('spanish-21',            'Spanish 21',              'table', 'LuxStake',       99.59, 1.00, 5000, FALSE, FALSE),
('pontoon',               'Pontoon',                 'table', 'LuxStake',       99.64, 1.00, 5000, FALSE, FALSE),
('double-exposure-bj',    'Double Exposure Blackjack','table','LuxStake',       99.33, 1.00, 5000, FALSE, FALSE),
('multihand-blackjack',   'Multi-Hand Blackjack',    'table', 'LuxStake',       99.50, 1.00, 5000, FALSE, FALSE),
-- ── ROULETTE ────────────────────────────────────────────────
('roulette-european',     'European Roulette',       'table', 'LuxStake',       97.30, 0.10, 5000, TRUE,  FALSE),
('roulette-american',     'American Roulette',       'table', 'LuxStake',       94.74, 0.10, 5000, FALSE, FALSE),
('roulette-french',       'French Roulette',         'table', 'LuxStake',       98.65, 0.10, 5000, FALSE, FALSE),
('roulette-mini',         'Mini Roulette',           'table', 'LuxStake',       96.15, 0.10, 1000, FALSE, FALSE),
('roulette-auto',         'Auto Roulette',           'table', 'LuxStake',       97.30, 0.10, 5000, FALSE, TRUE),
-- ── BACCARAT ────────────────────────────────────────────────
('punto-banco',           'Punto Banco',             'table', 'LuxStake',       98.94, 1.00, 5000, FALSE, FALSE),
('mini-baccarat',         'Mini Baccarat',           'table', 'LuxStake',       98.76, 0.50, 2000, FALSE, FALSE),
('baccarat-no-commission','No Commission Baccarat',  'table', 'LuxStake',       98.94, 1.00, 5000, FALSE, FALSE),
('speed-baccarat',        'Speed Baccarat',          'table', 'LuxStake',       98.94, 1.00, 5000, FALSE, TRUE),
('baccarat-squeeze',      'Baccarat Squeeze',        'table', 'LuxStake',       98.94, 1.00, 5000, FALSE, FALSE),
-- ── POKER ───────────────────────────────────────────────────
('casino-holdem',         'Casino Hold''em',          'table', 'LuxStake',       97.84, 1.00, 5000, FALSE, FALSE),
('texas-holdem-ai',       'Texas Hold''em vs AI',     'table', 'LuxStake',       97.50, 1.00, 5000, TRUE,  FALSE),
('three-card-poker',      'Three Card Poker',        'table', 'LuxStake',       97.99, 1.00, 5000, FALSE, FALSE),
('caribbean-stud',        'Caribbean Stud Poker',    'table', 'LuxStake',       97.22, 1.00, 5000, FALSE, FALSE),
('ultimate-texas-holdem', 'Ultimate Texas Hold''em',  'table', 'LuxStake',       99.47, 1.00, 5000, FALSE, FALSE),
('pai-gow-poker',         'Pai Gow Poker',           'table', 'LuxStake',       97.34, 1.00, 5000, FALSE, FALSE),
('let-it-ride',           'Let It Ride',             'table', 'LuxStake',       97.76, 1.00, 5000, FALSE, FALSE),
('video-poker-jacks',     'Video Poker - Jacks or Better','table','LuxStake',   99.54, 0.25, 2500, FALSE, FALSE),
('deuces-wild',           'Deuces Wild',             'table', 'LuxStake',       100.76,0.25, 2500, FALSE, FALSE),
('joker-poker',           'Joker Poker',             'table', 'LuxStake',       98.60, 0.25, 2500, FALSE, FALSE),
-- ── DICE GAMES ──────────────────────────────────────────────
('sic-bo',                'Sic Bo',                  'originals', 'LuxStake',   97.22, 0.10, 5000, FALSE, FALSE),
('super-sic-bo',          'Super Sic Bo',            'originals', 'LuxStake',   97.22, 0.10, 5000, FALSE, FALSE),
('hi-lo-dice',            'Hi-Lo Dice',              'originals', 'LuxStake',   98.00, 0.10, 5000, FALSE, FALSE),
('over-under-dice',       'Over/Under Dice',         'originals', 'LuxStake',   97.50, 0.10, 5000, FALSE, FALSE),
('dice-duel',             'Dice Duel',               'originals', 'LuxStake',   97.00, 0.10, 5000, FALSE, FALSE),
-- ── WHEEL GAMES ─────────────────────────────────────────────
('money-wheel',           'Money Wheel',             'originals', 'LuxStake',   96.23, 0.10, 5000, FALSE, FALSE),
('lucky-wheel',           'Lucky Wheel',             'originals', 'LuxStake',   96.50, 0.10, 5000, FALSE, FALSE),
('big-wheel',             'Big Wheel',               'originals', 'LuxStake',   96.15, 0.10, 5000, FALSE, FALSE),
('fortune-wheel',         'Fortune Wheel',           'originals', 'LuxStake',   96.30, 0.10, 5000, FALSE, FALSE),
('spin-and-win',          'Spin & Win',              'originals', 'LuxStake',   96.00, 0.10, 5000, FALSE, FALSE),
-- ── INSTANT / ORIGINALS ─────────────────────────────────────
('mines',                 'Mines',                   'originals', 'LuxStake',   97.00, 0.10, 5000, TRUE,  FALSE),
('plinko',                'Plinko',                  'originals', 'LuxStake',   97.50, 0.10, 5000, TRUE,  FALSE),
('crash',                 'Crash',                   'originals', 'LuxStake',   97.00, 0.10, 5000, TRUE,  FALSE),
('limbo',                 'Limbo',                   'originals', 'LuxStake',   99.00, 0.10, 5000, FALSE, FALSE),
('dice',                  'Dice',                    'originals', 'LuxStake',   98.00, 0.10, 5000, FALSE, FALSE),
('hi-lo',                 'Hi-Lo',                   'originals', 'LuxStake',   98.00, 0.10, 5000, FALSE, FALSE),
('coin-flip',             'Coin Flip',               'originals', 'LuxStake',   98.00, 0.10, 5000, FALSE, FALSE),
('keno',                  'Keno',                    'originals', 'LuxStake',   95.00, 0.10, 5000, FALSE, FALSE),
('bingo',                 'Bingo',                   'originals', 'LuxStake',   96.00, 0.10, 5000, FALSE, FALSE),
-- ── ARCADE ──────────────────────────────────────────────────
('wheel-of-fortune',      'Wheel of Fortune',        'originals', 'LuxStake',   96.00, 0.10, 5000, FALSE, FALSE),
('treasure-hunt',         'Treasure Hunt',           'originals', 'LuxStake',   96.50, 0.10, 5000, FALSE, FALSE),
('lucky-number',          'Lucky Number',            'originals', 'LuxStake',   96.00, 0.10, 5000, FALSE, FALSE),
('color-prediction',      'Color Prediction',        'originals', 'LuxStake',   98.00, 0.10, 5000, FALSE, FALSE),
('number-prediction',     'Number Prediction',       'originals', 'LuxStake',   96.00, 0.10, 5000, FALSE, FALSE),
('rocket-crash',          'Rocket Crash',            'originals', 'LuxStake',   97.00, 0.10, 5000, FALSE, TRUE),
('spin-race',             'Spin Race',               'originals', 'LuxStake',   96.00, 0.10, 5000, FALSE, FALSE),
('lucky-ball',            'Lucky Ball',              'originals', 'LuxStake',   96.50, 0.10, 5000, FALSE, FALSE),
('treasure-box',          'Treasure Box',            'originals', 'LuxStake',   96.00, 0.10, 5000, FALSE, FALSE),
('cash-drop',             'Cash Drop',               'originals', 'LuxStake',   96.50, 0.10, 5000, FALSE, FALSE);
