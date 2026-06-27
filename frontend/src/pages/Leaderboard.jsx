import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, TrendingUp } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import './Leaderboard.css';

const PERIODS = ['daily', 'weekly', 'monthly', 'alltime'];
const MEDALS = ['🥇', '🥈', '🥉'];
const RANK_COLORS = { 1: '#f5c518', 2: '#c0c0c0', 3: '#cd7f32' };

export default function Leaderboard() {
  const { user } = useAuth();
  const [period, setPeriod] = useState('weekly');
  const [data, setData] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/leaderboard?period=${period}`)
      .then(r => setData(r.data.leaderboard))
      .catch(() => {})
      .finally(() => setLoading(false));
    if (user) {
      api.get('/leaderboard/my-rank').then(r => setMyRank(r.data.rank)).catch(() => {});
    }
  }, [period, user]);

  const top3 = data.slice(0, 3);
  const rest = data.slice(3);

  return (
    <div className="leaderboard-page">
      <div className="lb-header">
        <h1><Trophy size={22} /> Leaderboard</h1>
        <p>Top players ranked by total wagered. Prizes paid out every week!</p>
      </div>

      {/* Period tabs */}
      <div className="period-tabs">
        {PERIODS.map(p => (
          <button key={p} className={`period-tab ${period === p ? 'active' : ''}`} onClick={() => setPeriod(p)}>
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      {/* Prize banner */}
      <div className="prize-banner">
        <div className="prize-item gold"><span>🥇 1st Place</span><strong>$5,000</strong></div>
        <div className="prize-item silver"><span>🥈 2nd Place</span><strong>$2,000</strong></div>
        <div className="prize-item bronze"><span>🥉 3rd Place</span><strong>$1,000</strong></div>
        <div className="prize-item"><span>🏅 4th–10th</span><strong>$100–$500</strong></div>
      </div>

      {user && myRank && (
        <div className="my-rank-bar">
          <TrendingUp size={16} /> Your current rank: <strong>#{myRank}</strong>
        </div>
      )}

      {loading ? (
        <div className="lb-loading">Loading rankings...</div>
      ) : data.length === 0 ? (
        <div className="lb-empty">No data yet for this period. Start playing to appear!</div>
      ) : (
        <>
          {/* Top 3 podium */}
          {top3.length > 0 && (
            <div className="podium">
              {[top3[1], top3[0], top3[2]].filter(Boolean).map((entry, idx) => {
                const realRank = entry.rank_position;
                return (
                  <motion.div key={entry.id} className={`podium-card rank-${realRank}`}
                    initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}>
                    <div className="podium-avatar">{entry.avatar}</div>
                    <div className="podium-medal">{MEDALS[realRank - 1]}</div>
                    <div className="podium-name">{entry.username}</div>
                    <div className="podium-wager">${parseFloat(entry.total_wagered || 0).toLocaleString()}</div>
                    <div className="podium-block" style={{ height: realRank === 1 ? 90 : realRank === 2 ? 65 : 45, background: RANK_COLORS[realRank] + '22', borderTop: `3px solid ${RANK_COLORS[realRank]}` }}>
                      <span style={{ color: RANK_COLORS[realRank] }}>#{realRank}</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Rest of table */}
          <div className="lb-table">
            <div className="lb-table-header">
              <span>Rank</span><span>Player</span><span>Wagered</span><span>Won</span><span>Profit</span>
            </div>
            {rest.map((entry, i) => (
              <motion.div key={entry.id}
                className={`lb-row ${user && entry.id === user.id ? 'mine' : ''}`}
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                <span className="lb-rank">#{entry.rank_position}</span>
                <span className="lb-player"><span className="lb-avatar">{entry.avatar}</span>{entry.username}</span>
                <span className="lb-wager">${parseFloat(entry.total_wagered || 0).toLocaleString()}</span>
                <span className="lb-won">${parseFloat(entry.total_won || 0).toLocaleString()}</span>
                <span className={`lb-profit ${parseFloat(entry.net_profit) >= 0 ? 'pos' : 'neg'}`}>
                  {parseFloat(entry.net_profit) >= 0 ? '+' : ''}${parseFloat(entry.net_profit || 0).toLocaleString()}
                </span>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
