import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, TrendingUp, Shield, ChevronRight } from 'lucide-react';
import api from '../api';
import GameCard from '../components/game/GameCard';
import { useSocket } from '../context/SocketContext';
import './Home.css';

const BANNERS = [
  { title: '200% Welcome Bonus', sub: 'Up to $500 on your first deposit', cta: 'Claim Now', color: '#f5c518', to: '/promotions' },
  { title: 'Crash & Win Big', sub: 'Cash out before the crash. Multipliers up to 1000x', cta: 'Play Now', color: '#00e701', to: '/game/crash' },
  { title: 'Live Casino VIP', sub: 'Real dealers. Real thrills. 24/7 live tables.', cta: 'Go Live', color: '#ef4444', to: '/lobby?category=live' },
];

export default function Home() {
  const navigate = useNavigate();
  const [games, setGames] = useState([]);
  const [banner, setBanner] = useState(0);
  const { betFeed } = useSocket();

  useEffect(() => {
    api.get('/games').then(res => setGames(res.data.games)).catch(() => {});
    const t = setInterval(() => setBanner(b => (b + 1) % BANNERS.length), 5000);
    return () => clearInterval(t);
  }, []);

  const popular = games.filter(g => g.is_popular).slice(0, 8);
  const newGames = games.filter(g => g.is_new).slice(0, 4);
  const originals = games.filter(g => g.category === 'originals');

  const b = BANNERS[banner];

  return (
    <div className="home">
      {/* Hero Banner */}
      <motion.div className="hero-banner" key={banner} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}
        style={{ borderColor: b.color + '44' }}>
        <div className="hero-content">
          <div className="hero-tag" style={{ color: b.color, borderColor: b.color + '44' }}>⚡ FEATURED</div>
          <h1 className="hero-title" style={{ color: b.color }}>{b.title}</h1>
          <p className="hero-sub">{b.sub}</p>
          <button className="hero-cta" style={{ background: b.color, color: '#0a0e1a' }} onClick={() => navigate(b.to)}>
            {b.cta} <ChevronRight size={16} />
          </button>
        </div>
        <div className="hero-graphic">
          <div className="hero-emoji">🎰</div>
          <div className="hero-orb" style={{ background: b.color + '22' }} />
        </div>
        <div className="banner-dots">
          {BANNERS.map((_, i) => (
            <button key={i} className={`dot ${i === banner ? 'active' : ''}`} style={{ background: i === banner ? b.color : undefined }} onClick={() => setBanner(i)} />
          ))}
        </div>
      </motion.div>

      {/* Live Bet Feed */}
      {betFeed.length > 0 && (
        <div className="bet-feed">
          <span className="feed-label">🔴 LIVE</span>
          <div className="feed-scroll">
            {betFeed.map((f, i) => <span key={i} className="feed-item">{f.msg}</span>)}
          </div>
        </div>
      )}

      {/* Stats Row */}
      <div className="stats-row">
        {[
          { icon: '🏆', label: 'Total Paid Out', value: '$12.4M+' },
          { icon: '👥', label: 'Active Players', value: '8,241' },
          { icon: '🎮', label: 'Games Available', value: `${games.length}+` },
          { icon: '⚡', label: 'Instant Payouts', value: '< 5 min' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <span className="stat-icon">{s.icon}</span>
            <div><p className="stat-value">{s.value}</p><p className="stat-label">{s.label}</p></div>
          </div>
        ))}
      </div>

      {/* LuxStake Originals */}
      {originals.length > 0 && (
        <section className="game-section">
          <div className="section-header">
            <h2><Zap size={18} className="section-icon green" /> LuxStake Originals</h2>
            <Link to="/lobby?category=originals" className="see-all">See All <ChevronRight size={14} /></Link>
          </div>
          <div className="games-grid">{originals.map(g => <GameCard key={g.id} game={g} />)}</div>
        </section>
      )}

      {/* Popular Games */}
      {popular.length > 0 && (
        <section className="game-section">
          <div className="section-header">
            <h2><TrendingUp size={18} className="section-icon gold" /> Popular Games</h2>
            <Link to="/lobby" className="see-all">See All <ChevronRight size={14} /></Link>
          </div>
          <div className="games-grid">{popular.map(g => <GameCard key={g.id} game={g} />)}</div>
        </section>
      )}

      {/* New Games */}
      {newGames.length > 0 && (
        <section className="game-section">
          <div className="section-header">
            <h2>✨ New Releases</h2>
            <Link to="/lobby" className="see-all">See All <ChevronRight size={14} /></Link>
          </div>
          <div className="games-grid">{newGames.map(g => <GameCard key={g.id} game={g} />)}</div>
        </section>
      )}

      {/* Why Us */}
      <section className="why-us">
        <h2>Why LuxStake?</h2>
        <div className="why-grid">
          {[
            { icon: '🔒', title: 'Provably Fair', desc: 'Every game result verifiable on-chain. True fairness guaranteed.' },
            { icon: '⚡', title: 'Instant Payouts', desc: 'Withdrawals processed in under 5 minutes, 24/7.' },
            { icon: '🎁', title: 'Daily Bonuses', desc: 'Login rewards, cashback, free spins and VIP rakeback.' },
            { icon: '🛡️', title: 'Secure & Licensed', desc: 'Bank-grade encryption. Responsible gambling tools built in.' },
          ].map(w => (
            <div key={w.title} className="why-card">
              <span className="why-icon">{w.icon}</span>
              <h3>{w.title}</h3>
              <p>{w.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
