import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, TrendingUp, Minus, Plus, Zap } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './GamePage.css';

const GAME_EMOJIS = { slots:'🎰', live:'🎬', originals:'⚡', sports:'⚽', table:'♠️' };

export default function GamePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, updateBalance } = useAuth();
  const [game, setGame] = useState(null);
  const [bet, setBet] = useState(1.00);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    api.get(`/games/${slug}`).then(res => setGame(res.data.game)).catch(() => navigate('/lobby'));
  }, [slug]);

  useEffect(() => {
    let timer;
    if (autoPlay && user) timer = setInterval(play, 1800);
    return () => clearInterval(timer);
  }, [autoPlay, bet, user]);

  const changeBet = (delta) => setBet(b => Math.max(0.1, parseFloat((b + delta).toFixed(2))));
  const halfBet = () => setBet(b => Math.max(0.1, parseFloat((b / 2).toFixed(2))));
  const doubleBet = () => setBet(b => parseFloat((b * 2).toFixed(2)));

  const play = async () => {
    if (!user) { toast.error('Please log in to play'); return; }
    if (loading) return;
    setLoading(true);
    try {
      const res = await api.post(`/games/${slug}/play`, { bet_amount: bet });
      const data = res.data;
      setResult(data);
      updateBalance(data.newBalance);
      setHistory(h => [{ ...data, id: Date.now() }, ...h].slice(0, 10));
      if (data.outcome === 'win') toast.success(`🏆 Won $${data.payout.toFixed(2)}! (${data.multiplier}x)`, { duration: 2000 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error placing bet');
      setAutoPlay(false);
    } finally {
      setLoading(false);
    }
  };

  if (!game) return <div className="game-loading"><span>🎰</span><p>Loading game...</p></div>;

  const emoji = GAME_EMOJIS[game.category] || '🎰';

  return (
    <div className="game-page">
      <button className="back-btn" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Back</button>

      <div className="game-layout">
        {/* Game viewport */}
        <div className="game-viewport">
          <div className="game-screen">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div key={result.id || 'result'} className={`result-display ${result.outcome}`}
                  initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="result-emoji">{result.outcome === 'win' ? '🏆' : '💀'}</div>
                  <div className="result-multiplier">{result.multiplier}x</div>
                  <div className={`result-amount ${result.outcome}`}>
                    {result.outcome === 'win' ? '+' : '-'}${result.outcome === 'win' ? result.payout.toFixed(2) : bet.toFixed(2)}
                  </div>
                  {result.gameData && (
                    <div className="result-data">
                      {Object.entries(result.gameData).map(([k, v]) => (
                        <span key={k} className="data-chip">{k}: <strong>{typeof v === 'number' ? v.toFixed(2) : String(v)}</strong></span>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div key="idle" className="game-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <div className="idle-emoji">{emoji}</div>
                  <p>{game.name}</p>
                  <span className="idle-hint">Place a bet to start</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bet history strip */}
          {history.length > 0 && (
            <div className="history-strip">
              {history.map((h, i) => (
                <span key={h.id || i} className={`hist-chip ${h.outcome}`}>
                  {h.outcome === 'win' ? `+$${h.payout.toFixed(2)}` : `-$${bet.toFixed(2)}`}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Bet Panel */}
        <div className="bet-panel">
          <div className="game-info-header">
            <span className="game-icon-big">{emoji}</span>
            <div>
              <h2>{game.name}</h2>
              <p className="game-provider">{game.provider}</p>
            </div>
          </div>

          <div className="panel-stat-row">
            <div className="panel-stat"><span>RTP</span><strong className="gold">{game.rtp}%</strong></div>
            <div className="panel-stat"><span>Min Bet</span><strong>${game.min_bet}</strong></div>
            <div className="panel-stat"><span>Max Bet</span><strong>${game.max_bet}</strong></div>
          </div>

          <div className="bet-section">
            <label className="bet-label">Bet Amount</label>
            <div className="bet-controls">
              <button className="bet-btn" onClick={() => changeBet(-0.5)}><Minus size={14} /></button>
              <input
                type="number"
                className="bet-input"
                value={bet}
                min={game.min_bet}
                max={game.max_bet}
                step="0.5"
                onChange={e => setBet(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
              />
              <button className="bet-btn" onClick={() => changeBet(0.5)}><Plus size={14} /></button>
            </div>
            <div className="bet-quick">
              <button onClick={halfBet}>½</button>
              <button onClick={doubleBet}>2×</button>
              <button onClick={() => setBet(5)}>$5</button>
              <button onClick={() => setBet(10)}>$10</button>
              <button onClick={() => setBet(50)}>$50</button>
              <button onClick={() => setBet(100)}>$100</button>
            </div>
          </div>

          {user && (
            <div className="balance-display">
              <span>Balance</span>
              <strong className="gold">${parseFloat(user.balance).toFixed(2)}</strong>
            </div>
          )}

          <button className={`play-now-btn ${loading ? 'loading' : ''}`} onClick={play} disabled={loading || !user}>
            {loading ? <span className="spin-ring" /> : <Zap size={18} fill="currentColor" />}
            {loading ? 'Playing...' : user ? 'Place Bet' : 'Log In to Play'}
          </button>

          <button
            className={`auto-btn ${autoPlay ? 'active' : ''}`}
            onClick={() => setAutoPlay(v => !v)}
            disabled={!user}
          >
            {autoPlay ? '⏹ Stop Auto' : '▶ Auto Play'}
          </button>

          <div className="rng-note">
            <TrendingUp size={12} /> Provably fair RNG · All results verifiable
          </div>
        </div>
      </div>
    </div>
  );
}
