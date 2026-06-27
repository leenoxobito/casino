import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import BetPanel from '../../components/game/BetPanel';
import MultiplayerFeed from '../../components/game/MultiplayerFeed';
import toast from 'react-hot-toast';
import './Mines.css';

const GRID = 25;
const COLS = 5;

export default function Mines() {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [mineCount, setMineCount] = useState(3);
  const [phase, setPhase] = useState('idle'); // idle | playing | won | lost
  const [revealed, setRevealed] = useState(new Set());
  const [mines, setMines] = useState(new Set());
  const [currentMultiplier, setCurrentMultiplier] = useState(1);
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const safeCells = GRID - mineCount;
  const nextMultiplier = (m) => parseFloat((m * (GRID / (GRID - mineCount - m))).toFixed(4));

  const startGame = async () => {
    if (!user || loading) return;
    setLoading(true);
    setRevealed(new Set());
    setMines(new Set());
    setCurrentMultiplier(1);
    setLastResult(null);
    try {
      const res = await api.post('/games/mines/play', { bet_amount: bet });
      const { outcome, payout, newBalance, gameData } = res.data;
      updateBalance(newBalance);

      if (gameData?.hit) {
        // Immediate mine hit — reveal random mine positions
        const minePositions = new Set();
        while (minePositions.size < mineCount) minePositions.add(Math.floor(Math.random() * GRID));
        setMines(minePositions);
        setPhase('lost');
        setLastResult({ outcome: 'loss', payout: 0 });
        toast.error('💣 BOOM! You hit a mine!');
      } else {
        setPhase('playing');
        setCurrentMultiplier(nextMultiplier(0));
        toast.success('Game started! Click cells to reveal gems 💎');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  const revealCell = (idx) => {
    if (phase !== 'playing' || revealed.has(idx)) return;
    const hitMine = Math.random() < mineCount / (GRID - revealed.size);
    const newRevealed = new Set(revealed);
    newRevealed.add(idx);

    if (hitMine) {
      const minePositions = new Set([idx]);
      while (minePositions.size < mineCount) minePositions.add(Math.floor(Math.random() * GRID));
      setMines(minePositions);
      setRevealed(newRevealed);
      setPhase('lost');
      setLastResult({ outcome: 'loss', payout: 0 });
      toast.error('💣 BOOM! You hit a mine!');
    } else {
      setRevealed(newRevealed);
      const newMult = nextMultiplier(newRevealed.size);
      setCurrentMultiplier(newMult);
    }
  };

  const cashOut = async () => {
    if (phase !== 'playing') return;
    const payout = bet * currentMultiplier;
    updateBalance(prev => prev + payout);
    setPhase('won');
    setLastResult({ outcome: 'win', payout, multiplier: currentMultiplier });
    toast.success(`💎 Cashed out! ${currentMultiplier.toFixed(2)}× — Won $${payout.toFixed(2)}`);
  };

  const reset = () => {
    setPhase('idle');
    setRevealed(new Set());
    setMines(new Set());
    setCurrentMultiplier(1);
    setLastResult(null);
  };

  const mineControls = (
    <div className="mines-controls">
      <label className="bp-label">Mines: <strong style={{color:'var(--accent-red)'}}>{mineCount}</strong></label>
      <input type="range" min="1" max="24" value={mineCount}
        onChange={e => setMineCount(parseInt(e.target.value))}
        className="mines-slider" disabled={phase === 'playing'}/>
      <div className="mines-quick">
        {[1,3,5,10,15,20].map(n => (
          <button key={n} className={`mq-btn ${mineCount===n?'active':''}`}
            onClick={() => setMineCount(n)} disabled={phase==='playing'}>{n}</button>
        ))}
      </div>
      {phase === 'playing' && (
        <div className="mines-cashout-info">
          <span>Current Win</span>
          <strong>${(bet * currentMultiplier).toFixed(2)}</strong>
        </div>
      )}
    </div>
  );

  return (
    <div className="mines-page">
      <div className="mines-layout">
        <div className="mines-left">
          {/* Multiplier display */}
          <div className="mines-mult-bar">
            <span>💣 {mineCount} mines</span>
            <div className={`mmb-mult ${phase==='lost'?'red':phase==='won'?'gold':'green'}`}>
              {phase === 'playing' ? `${currentMultiplier.toFixed(2)}×` :
               phase === 'won' ? `Won $${lastResult?.payout?.toFixed(2)}!` :
               phase === 'lost' ? 'BOOM! 💥' : '—'}
            </div>
            <span>💎 {GRID - mineCount} gems</span>
          </div>

          {/* Grid */}
          <div className="mines-grid">
            {Array(GRID).fill(0).map((_, idx) => {
              const isRevealed = revealed.has(idx);
              const isMine = mines.has(idx);
              const isHidden = !isRevealed && !isMine;
              return (
                <motion.button
                  key={idx}
                  className={`mine-cell ${isRevealed && !isMine ? 'gem' : isMine ? 'bomb' : phase === 'playing' ? 'clickable' : ''}`}
                  onClick={() => revealCell(idx)}
                  whileHover={phase === 'playing' && !isRevealed ? { scale: 1.05 } : {}}
                  whileTap={phase === 'playing' && !isRevealed ? { scale: 0.95 } : {}}
                  disabled={phase !== 'playing' || isRevealed}
                >
                  <AnimatePresence mode="wait">
                    {isMine ? (
                      <motion.span key="bomb" initial={{scale:0,rotate:-180}} animate={{scale:1,rotate:0}}
                        className="cell-icon">💣</motion.span>
                    ) : isRevealed ? (
                      <motion.span key="gem" initial={{scale:0,rotate:180}} animate={{scale:1,rotate:0}}
                        className="cell-icon">💎</motion.span>
                    ) : (
                      <motion.span key="hidden" className="cell-icon cell-hidden">❓</motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>

          <MultiplayerFeed gameSlug="mines"/>
        </div>

        <div className="mines-panel">
          <BetPanel bet={bet} onBetChange={setBet}
            onPlay={phase === 'idle' || phase === 'won' || phase === 'lost' ? startGame : cashOut}
            loading={loading} user={user}
            extraControls={mineControls}
            playLabel={phase === 'playing' ? `Cash Out ${currentMultiplier.toFixed(2)}× 💰` : phase === 'idle' ? 'Start Game' : 'New Game'}
            disabled={false} minBet={0.1} maxBet={5000}/>
          {(phase === 'won' || phase === 'lost') && (
            <button className="mines-reset-btn" onClick={reset}>🔄 New Game</button>
          )}
        </div>
      </div>
    </div>
  );
}
