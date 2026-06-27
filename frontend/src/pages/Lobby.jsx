import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import api from '../api';
import GameCard from '../components/game/GameCard';
import './Lobby.css';

const CATEGORIES = [
  { id: 'all',       label: '🎮 All Games' },
  { id: 'slots',     label: '🎰 Slots (50)' },
  { id: 'originals', label: '⚡ Originals' },
  { id: 'table',     label: '♠️ Table Games' },
];

const SUBCATEGORIES = {
  slots: [
    { id: 'all-slots',  label: 'All Slots' },
    { id: 'classic',    label: '🍒 Classic' },
    { id: 'popular',    label: '🔥 Popular' },
    { id: 'megaways',   label: '💥 Megaways' },
    { id: 'highvol',    label: '⚡ High Volatility' },
    { id: 'mythology',  label: '⚔️ Mythology' },
    { id: 'asian',      label: '🐉 Asian' },
    { id: 'jackpot',    label: '💰 Jackpot' },
  ],
  table: [
    { id: 'all-table',  label: 'All Table' },
    { id: 'blackjack',  label: '♠️ Blackjack' },
    { id: 'roulette',   label: '🎡 Roulette' },
    { id: 'baccarat',   label: '♦️ Baccarat' },
    { id: 'poker',      label: '🃏 Poker' },
  ],
  originals: [
    { id: 'all-orig',   label: 'All' },
    { id: 'instant',    label: '⚡ Instant' },
    { id: 'dice-games', label: '🎲 Dice' },
    { id: 'wheel',      label: '🎡 Wheel' },
    { id: 'arcade',     label: '🕹️ Arcade' },
  ],
};

const SLOT_SLUGS = {
  classic:   ['book-of-ra','book-of-dead','starburst','gonzos-quest','cleopatra','lucky-ladys-charm','fire-joker','double-diamond','triple-diamond','hot-hot-fruit'],
  popular:   ['sweet-bonanza','gates-of-olympus','big-bass-bonanza','wolf-gold','buffalo-king','fruit-party','aztec-gold','legacy-of-dead','jammin-jars','razor-shark'],
  megaways:  ['bonanza-megaways','extra-chilli-megaways','buffalo-king-megaways','great-rhino-megaways','rainbow-riches-megaways'],
  highvol:   ['dead-or-alive-2','money-train-3','wanted-dead-or-wild','chaos-crew','mental'],
  mythology: ['zeus-vs-hades','rise-of-olympus','medusa','hercules','poseidon'],
  asian:     ['lucky-neko','dragons-luck','panda-fortune','golden-dragon','prosperity-lion'],
  jackpot:   ['mega-moolah','divine-fortune','hall-of-gods','mega-fortune','wowpot'],
};

const TABLE_SLUGS = {
  blackjack: ['blackjack-classic','blackjack-european','blackjack-atlantic','blackjack-vegas','spanish-21','pontoon','double-exposure-bj','multihand-blackjack'],
  roulette:  ['roulette-european','roulette-american','roulette-french','roulette-mini','roulette-auto'],
  baccarat:  ['punto-banco','mini-baccarat','baccarat-no-commission','speed-baccarat','baccarat-squeeze'],
  poker:     ['casino-holdem','texas-holdem-ai','three-card-poker','caribbean-stud','ultimate-texas-holdem','pai-gow-poker','let-it-ride','video-poker-jacks','deuces-wild','joker-poker'],
};

const ORIG_SLUGS = {
  instant:    ['crash','rocket-crash','mines','plinko','limbo','dice','hi-lo','coin-flip','keno','bingo'],
  'dice-games':['sic-bo','super-sic-bo','hi-lo-dice','over-under-dice','dice-duel'],
  wheel:      ['money-wheel','lucky-wheel','big-wheel','fortune-wheel','spin-and-win'],
  arcade:     ['wheel-of-fortune','treasure-hunt','lucky-number','color-prediction','number-prediction','rocket-crash','spin-race','lucky-ball','treasure-box','cash-drop'],
};

export default function Lobby() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sub, setSub] = useState('all-slots');

  const category = searchParams.get('category') || 'all';

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (category !== 'all') params.category = category === 'table' ? 'table' : category;
    if (search) params.search = search;
    api.get('/games', { params })
      .then(res => setGames(res.data.games))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category, search]);

  const setCategory = (cat) => {
    setSearchParams(cat === 'all' ? {} : { category: cat });
    setSub(cat === 'slots' ? 'all-slots' : cat === 'table' ? 'all-table' : 'all-orig');
  };

  // Filter by subcategory
  const filteredGames = (() => {
    if (!games.length) return [];
    if (category === 'slots') {
      if (sub === 'all-slots') return games;
      return games.filter(g => (SLOT_SLUGS[sub] || []).includes(g.slug));
    }
    if (category === 'table') {
      if (sub === 'all-table') return games;
      return games.filter(g => (TABLE_SLUGS[sub] || []).includes(g.slug));
    }
    if (category === 'originals') {
      if (sub === 'all-orig') return games;
      return games.filter(g => (ORIG_SLUGS[sub] || []).includes(g.slug));
    }
    return games;
  })();

  const subs = SUBCATEGORIES[category];

  return (
    <div className="lobby">
      <div className="lobby-header">
        <h1>Game Lobby</h1>
        <div className="lobby-search">
          <Search size={16} className="search-icon" />
          <input
            placeholder="Search games..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {/* Main category tabs */}
      <div className="category-tabs">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            className={`cat-tab ${category === cat.id ? 'active' : ''}`}
            onClick={() => setCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Subcategory tabs */}
      {subs && (
        <div className="sub-tabs">
          {subs.map(s => (
            <button
              key={s.id}
              className={`sub-tab ${sub === s.id ? 'active' : ''}`}
              onClick={() => setSub(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="games-grid skeleton-grid">
          {Array(12).fill(0).map((_, i) => (
            <div key={i} className="skeleton-card">
              <div className="skeleton-thumb" />
              <div className="skeleton-info">
                <div className="skeleton-line" />
                <div className="skeleton-line short" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="lobby-empty">
          <p>🎰 No games found{search ? ` for "${search}"` : ''}.</p>
        </div>
      ) : (
        <motion.div className="games-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {filteredGames.map((g, i) => (
            <motion.div key={g.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.02, 0.4) }}>
              <GameCard game={g} />
            </motion.div>
          ))}
        </motion.div>
      )}

      <p className="game-count">{filteredGames.length} game{filteredGames.length !== 1 ? 's' : ''}</p>
    </div>
  );
}
