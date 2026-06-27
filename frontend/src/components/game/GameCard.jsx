import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Star } from 'lucide-react';
import './GameCard.css';

const GAME_EMOJIS = {
  slots: ['🎰', '🍒', '💎', '🃏', '⭐'],
  live: ['🎬', '🎲', '♠️', '🃏', '🎯'],
  originals: ['💥', '🚀', '💣', '🎯', '⚡'],
  sports: ['⚽', '🏀', '🎾', '🏈', '🥊'],
  table: ['♠️', '♥️', '♦️', '♣️', '🃏'],
};

function getEmoji(category, name) {
  const list = GAME_EMOJIS[category] || GAME_EMOJIS.slots;
  return list[name.length % list.length];
}

const CATEGORY_COLORS = {
  slots: '#f5c518',
  live: '#ef4444',
  originals: '#00e701',
  sports: '#3b82f6',
  table: '#8b5cf6',
};

export default function GameCard({ game }) {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      className="game-card"
      whileHover={{ y: -4 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => navigate(`/game/${game.slug}`)}
    >
      <div className="game-thumb" style={{ borderColor: hovered ? CATEGORY_COLORS[game.category] : 'transparent' }}>
        <div className="game-emoji">{getEmoji(game.category, game.name)}</div>
        <div className="game-overlay" style={{ opacity: hovered ? 1 : 0 }}>
          <button className="play-btn"><Play size={18} fill="currentColor" /> Play</button>
        </div>
        <div className="game-badges">
          {game.is_popular && <span className="badge hot">🔥 HOT</span>}
          {game.is_new && <span className="badge new">✨ NEW</span>}
        </div>
        <span className="category-tag" style={{ background: CATEGORY_COLORS[game.category] + '22', color: CATEGORY_COLORS[game.category] }}>
          {game.category.toUpperCase()}
        </span>
      </div>
      <div className="game-info">
        <p className="game-name">{game.name}</p>
        <div className="game-meta">
          <span className="provider">{game.provider}</span>
          <span className="rtp"><Star size={10} /> {game.rtp}%</span>
        </div>
      </div>
    </motion.div>
  );
}
