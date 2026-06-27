import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import BetPanel from '../../components/game/BetPanel';
import MultiplayerFeed from '../../components/game/MultiplayerFeed';
import toast from 'react-hot-toast';
import './Dice.css';

const DICE_FACES = ['⚀','⚁','⚂','⚃','⚄','⚅'];

export default function Dice() {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [target, setTarget] = useState(50);
  const [mode, setMode] = useState('under'); // under | over
  const [result, setResult] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState([]);
  const [diceFrame, setDiceFrame] = useState(0);

  const winChance = mode === 'under' ? target - 1 : 100 - target;
  const multiplier = parseFloat((98 / winChance).toFixed(4));

  const play = async () => {
    if (!user || rolling) return;
    setRolling(true);
    setResult(null);

    // Animate dice rolling
    let frames = 0;
    const rollInterval = setInterval(() => {
      setDiceFrame(Math.floor(Math.random() * 6));
      frames++;
      if (frames > 12) clearInterval(rollInterval);
    }, 80);

    try {
      const res = await api.post('/games/dice/play', { bet_amount: bet });
      const { outcome, payout, newBalance, gameData } = res.data;
      updateBalance(newBalance);
      setTimeout(() => {
        clearInterval(rollInterval);
        setResult({ roll: gameData?.roll || 50, outcome, payout });
        setHistory(h => [{ roll: gameData?.roll, outcome }, ...h].slice(0, 12));
        if (outcome === 'win') toast.success(`🎲 Rolled ${parseFloat(gameData?.roll).toFixed(2)}! Won $${payout.toFixed(2)}`);
        else toast.error(`🎲 Rolled ${parseFloat(gameData?.roll).toFixed(2)}! Lost`);
        setRolling(false);
      }, 1000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
      clearInterval(rollInterval);
      setRolling(false);
    }
  };

  const diceControls = (
    <div className="dice-controls">
      <div className="dice-section">
        <label className="bp-label">Roll Target: <strong style={{color:'var(--accent-gold)'}}>{target}</strong></label>
        <input type="range" min="2" max="98" value={target}
          onChange={e => setTarget(parseInt(e.target.value))} className="dice-slider"/>
        <div className="dice-mode-row">
          <button className={`dice-mode-btn ${mode==='under'?'active':''}`} onClick={()=>setMode('under')}>
            Under {target}
          </button>
          <button className={`dice-mode-btn ${mode==='over'?'active':''}`} onClick={()=>setMode('over')}>
            Over {target}
          </button>
        </div>
      </div>
      <div className="dice-odds">
        <div><span>Win Chance</span><strong>{winChance}%</strong></div>
        <div><span>Multiplier</span><strong style={{color:'var(--accent-gold)'}}>{multiplier}×</strong></div>
        <div><span>Payout</span><strong style={{color:'var(--accent-green)'}}>${(bet * multiplier).toFixed(2)}</strong></div>
      </div>
    </div>
  );

  return (
    <div className="dice-page">
      <div className="dice-layout">
        <div className="dice-left">
          {/* Main display */}
          <div className="dice-display">
            <div className="dice-history-strip">
              {history.map((h, i) => (
                <span key={i} className={`dh-chip ${h.outcome}`}>{parseFloat(h.roll).toFixed(1)}</span>
              ))}
            </div>

            <div className="dice-arena">
              {/* Dice faces */}
              <div className="dice-faces-row">
                {[0,1,2].map(i => (
                  <motion.div key={i} className={`dice-face ${rolling ? 'rolling' : ''}`}
                    animate={rolling ? { rotate: [0, 180, 360], scale: [1, 1.2, 1] } : {}}
                    transition={{ duration: 0.3, repeat: rolling ? Infinity : 0 }}>
                    {DICE_FACES[rolling ? diceFrame : (result ? Math.floor(parseFloat(result.roll) / 17) : i * 2)]}
                  </motion.div>
                ))}
              </div>

              {/* Roll result */}
              <AnimatePresence mode="wait">
                {result && !rolling && (
                  <motion.div key={result.roll} className={`dice-result ${result.outcome}`}
                    initial={{scale:0,opacity:0}} animate={{scale:1,opacity:1}} exit={{opacity:0}}>
                    <div className="dr-value">{parseFloat(result.roll).toFixed(2)}</div>
                    <div className="dr-label">
                      {result.outcome === 'win' ? `✅ ${mode === 'under' ? 'Under' : 'Over'} ${target} — Win!` : `❌ ${mode === 'under' ? 'Over' : 'Under'} ${target} — Loss`}
                    </div>
                    {result.outcome === 'win' && <div className="dr-payout">+${result.payout.toFixed(2)}</div>}
                  </motion.div>
                )}
                {!result && !rolling && (
                  <motion.div key="idle" className="dice-idle" initial={{opacity:0}} animate={{opacity:1}}>
                    <div className="di-emoji">🎲</div>
                    <p>Roll the dice</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Target line */}
              <div className="dice-number-line">
                <div className="dnl-track">
                  <div className={`dnl-zone ${mode==='under'?'green':'red'}`} style={{width:`${target}%`}}/>
                  <div className={`dnl-zone ${mode==='over'?'green':'red'}`} style={{width:`${100-target}%`}}/>
                  <div className="dnl-marker" style={{left:`${target}%`}}>
                    <span>{target}</span>
                  </div>
                  {result && !rolling && (
                    <motion.div className="dnl-result-marker" style={{left:`${parseFloat(result.roll)}%`}}
                      initial={{scale:0}} animate={{scale:1}}>
                      <span>{parseFloat(result.roll).toFixed(1)}</span>
                    </motion.div>
                  )}
                </div>
                <div className="dnl-labels"><span>0</span><span>50</span><span>100</span></div>
              </div>
            </div>
          </div>

          <MultiplayerFeed gameSlug="dice"/>
        </div>

        <BetPanel bet={bet} onBetChange={setBet} onPlay={play}
          loading={rolling} user={user}
          extraControls={diceControls}
          playLabel="Roll Dice 🎲" minBet={0.1} maxBet={5000}/>
      </div>
    </div>
  );
}
