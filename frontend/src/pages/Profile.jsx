import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import './Profile.css';

const AVATARS = ['🎰','🃏','🎲','🎯','🏆','💎','🌟','🔥','⚡','🎪','🦁','🐉'];
const GOLD = 'var(--accent-gold)';

export default function Profile() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!user) return;
    api.get('/wallet/stats').then(r => setStats(r.data)).catch(() => {});
  }, [user]);

  if (!user) return <div className="profile-guest"><p>🔒 Log in to view your profile</p></div>;

  const winRate = stats ? ((stats.total_wins / Math.max(stats.total_bets, 1)) * 100).toFixed(1) : 0;
  const wagerProgress = Math.min((parseFloat(stats?.total_wagered || 0) / 10000) * 100, 100);

  return (
    <div className="profile-page">
      <motion.div className="profile-hero" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="profile-avatar-big">{user.avatar}</div>
        <div className="profile-info">
          <h1>{user.username}</h1>
          <p className="profile-email">{user.email}</p>
          <span className={`profile-role ${user.role}`}>
            {user.role === 'admin' ? '👑 Admin' : '🎮 Player'}
          </span>
        </div>
        <div className="profile-balance">
          <span>Balance</span>
          <strong>${parseFloat(user.balance).toFixed(2)}</strong>
        </div>
      </motion.div>

      <div className="card avatar-section">
        <h3>Choose Avatar</h3>
        <div className="avatar-grid">
          {AVATARS.map(a => (
            <button key={a} className={`avatar-opt ${user.avatar === a ? 'active' : ''}`}>{a}</button>
          ))}
        </div>
        <p className="avatar-note">Avatar customisation coming soon</p>
      </div>

      {stats && (
        <div className="profile-stats-grid">
          {[
            { label: 'Total Bets',    value: stats.total_bets || 0,                                        icon: '🎲', color: '#8b5cf6' },
            { label: 'Total Wins',    value: stats.total_wins || 0,                                        icon: '🏆', color: GOLD },
            { label: 'Win Rate',      value: `${winRate}%`,                                                icon: '📊', color: '#06b6d4' },
            { label: 'Total Wagered', value: `$${parseFloat(stats.total_wagered || 0).toFixed(0)}`,        icon: '💸', color: GOLD },
            { label: 'Total Won',     value: `$${parseFloat(stats.total_won || 0).toFixed(0)}`,            icon: '💰', color: '#22c55e' },
            { label: 'Net P&L',       value: `$${parseFloat(stats.net_profit || 0).toFixed(0)}`,           icon: '📈', color: parseFloat(stats.net_profit) >= 0 ? '#22c55e' : '#ef4444' },
          ].map(s => (
            <div key={s.label} className="profile-stat">
              <span className="ps-icon">{s.icon}</span>
              <p className="ps-value" style={{ color: s.color }}>{s.value}</p>
              <p className="ps-label">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="card vip-section">
        <h3><Award size={16} /> VIP Progress</h3>
        <div className="vip-bar-wrap">
          <div className="vip-bar">
            <div className="vip-fill" style={{ width: `${wagerProgress}%` }} />
          </div>
          <div className="vip-labels">
            <span>Bronze</span><span>Silver</span><span>Gold</span><span>Platinum</span><span>Diamond</span>
          </div>
        </div>
        <p className="vip-note">
          Wager $10,000 to reach Silver VIP · Current: ${parseFloat(stats?.total_wagered || 0).toFixed(0)}
        </p>
      </div>
    </div>
  );
}
