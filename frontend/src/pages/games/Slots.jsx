import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import BetPanel from '../../components/game/BetPanel';
import MultiplayerFeed from '../../components/game/MultiplayerFeed';
import toast from 'react-hot-toast';
import './Slots.css';

const SYMBOL_SETS = {
  classic:    ['🍒','🍋','🍊','🍇','⭐','💎','7️⃣','🔔','🍀','💰'],
  egypt:      ['𓂀','🏺','💎','🐍','🦅','⚱️','🌙','☀️','🔱','👁️'],
  space:      ['🚀','🛸','⭐','🌙','💫','🪐','☄️','👾','🌌','🔭'],
  gems:       ['💎','💍','💠','🔷','🔹','💙','🩵','✨','🌟','⚡'],
  mythology:  ['⚡','🔱','🏛️','🦅','🐉','🌊','🌋','⚔️','🛡️','🏆'],
  fruit:      ['🍒','🍓','🍑','🍉','🍇','🍋','🍊','🥝','🍍','🎰'],
  asian:      ['🐉','🏮','🎋','🎍','🌸','⛩️','🥢','🎎','🎏','💴'],
  jackpot:    ['💰','💎','🏆','⭐','🎰','7️⃣','💵','👑','🌟','🔥'],
};

const PAYLINES = 3;
const REELS = 5;
const VISIBLE = 3;

function getSymbols(theme) {
  return SYMBOL_SETS[theme] || SYMBOL_SETS.classic;
}

function generateReel(symbols, size = 30) {
  return Array.from({ length: size }, () => symbols[Math.floor(Math.random() * symbols.length)]);
}

export default function Slots({ theme = 'classic', gameName = 'Classic Slots', slug = 'starburst' }) {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [reels, setReels] = useState(() => {
    const syms = getSymbols(theme);
    return Array(REELS).fill(0).map(() => generateReel(syms));
  });
  const [reelOffsets, setReelOffsets] = useState(Array(REELS).fill(0));
  const [visibleSymbols, setVisibleSymbols] = useState(() => {
    const syms = getSymbols(theme);
    return Array(REELS).fill(0).map(() => [syms[0], syms[1], syms[2]]);
  });
  const [result, setResult] = useState(null);
  const [winLines, setWinLines] = useState([]);
  const [history, setHistory] = useState([]);
  const [autoPlay, setAutoPlay] = useState(false);
  const autoRef = useRef(false);
  const symbols = getSymbols(theme);

  useEffect(() => {
    autoRef.current = autoPlay;
  }, [autoPlay]);

  const animateReels = (finalSymbols) => {
    return new Promise(resolve => {
      const spinDurations = REELS_arr => REELS_arr.map((_, i) => 800 + i * 200);
      const durations = spinDurations(Array(REELS).fill(0));
      let done = 0;

      Array(REELS).fill(0).forEach((_, reelIdx) => {
        let frame = 0;
        const total = Math.floor(durations[reelIdx] / 60);
        const interval = setInterval(() => {
          frame++;
          setVisibleSymbols(prev => {
            const next = [...prev];
            if (frame >= total) {
              next[reelIdx] = finalSymbols[reelIdx];
            } else {
              next[reelIdx] = Array(VISIBLE).fill(0).map(() => symbols[Math.floor(Math.random() * symbols.length)]);
            }
            return next;
          });
          if (frame >= total) {
            clearInterval(interval);
            done++;
            if (done === REELS) resolve();
          }
        }, 60);
      });
    });
  };

  const checkWinLines = (grid) => {
    const lines = [];
    // Middle row win
    const middleRow = grid.map(reel => reel[1]);
    const firstSym = middleRow[0];
    if (middleRow.every(s => s === firstSym)) lines.push({ row: 1, symbol: firstSym, count: REELS });
    else {
      let count = 1;
      for (let i = 1; i < REELS; i++) { if (middleRow[i] === firstSym) count++; else break; }
      if (count >= 3) lines.push({ row: 1, symbol: firstSym, count });
    }
    return lines;
  };

  const spin = async () => {
    if (!user || spinning) return;
    setSpinning(true);
    setResult(null);
    setWinLines([]);

    try {
      const res = await api.post(`/games/${slug}/play`, { bet_amount: bet });
      const { outcome, payout, multiplier, newBalance } = res.data;
      updateBalance(newBalance);

      // Generate final grid based on outcome
      const finalGrid = Array(REELS).fill(0).map((_, i) => {
        if (outcome === 'win' && multiplier >= 5) {
          // Big win: match middle row
          const winSym = symbols[Math.floor(Math.random() * symbols.length)];
          return [symbols[Math.floor(Math.random() * symbols.length)], winSym, symbols[Math.floor(Math.random() * symbols.length)]];
        }
        return Array(VISIBLE).fill(0).map(() => symbols[Math.floor(Math.random() * symbols.length)]);
      });

      // If win, force some matching symbols
      if (outcome === 'win') {
        const matchSym = symbols[Math.floor(Math.random() * symbols.length)];
        const matchCount = multiplier >= 50 ? 5 : multiplier >= 10 ? 4 : 3;
        for (let i = 0; i < matchCount; i++) finalGrid[i][1] = matchSym;
      }

      await animateReels(finalGrid);

      const wins = checkWinLines(finalGrid);
      setWinLines(wins);
      setResult({ outcome, payout, multiplier });
      setHistory(h => [{ outcome, multiplier, payout }, ...h].slice(0, 10));

      if (outcome === 'win') {
        toast.success(`🎰 ${multiplier.toFixed(2)}× — Won $${payout.toFixed(2)}!`, { duration: 3000 });
      }

      // Auto play
      if (autoRef.current) setTimeout(spin, 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setSpinning(false);
    }
  };

  return (
    <div className="slots-page">
      <div className="slots-layout">
        <div className="slots-left">
          {/* History strip */}
          <div className="slots-history">
            {history.map((h, i) => (
              <span key={i} className={`sh-chip ${h.outcome}`}>
                {h.outcome === 'win' ? `${h.multiplier.toFixed(1)}×` : '×'}
              </span>
            ))}
          </div>

          {/* Slot machine */}
          <div className="slot-machine">
            <div className="sm-top-bar">
              <span>🎰 {gameName}</span>
              <span className="sm-theme">{theme.toUpperCase()}</span>
            </div>

            {/* Reels */}
            <div className="sm-reels-wrap">
              <div className="sm-payline top"/>
              <div className="sm-payline mid"/>
              <div className="sm-payline bot"/>
              <div className="sm-reels">
                {visibleSymbols.map((reel, ri) => (
                  <div key={ri} className={`sm-reel ${spinning ? 'spinning' : ''}`}>
                    {reel.map((sym, si) => (
                      <div key={si} className={`sm-cell ${winLines.some(w => w.row === si && ri < w.count) ? 'winning' : ''}`}>
                        {sym}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Win display */}
            <AnimatePresence>
              {result?.outcome === 'win' && (
                <motion.div className="sm-win-banner"
                  initial={{scale:0,opacity:0}} animate={{scale:1,opacity:1}} exit={{opacity:0}}>
                  <span className="smw-mult">{result.multiplier.toFixed(2)}×</span>
                  <span className="smw-amount">+${result.payout.toFixed(2)}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="sm-bottom-bar">
              <div className="sm-stat"><span>Lines</span><strong>{PAYLINES}</strong></div>
              <div className="sm-stat"><span>Bet/Line</span><strong>${(bet / PAYLINES).toFixed(2)}</strong></div>
              <div className="sm-stat"><span>Total Bet</span><strong>${bet.toFixed(2)}</strong></div>
            </div>
          </div>

          {/* Auto play toggle */}
          <button className={`slots-auto-btn ${autoPlay ? 'active' : ''}`}
            onClick={() => setAutoPlay(v => !v)} disabled={spinning}>
            {autoPlay ? '⏹ Stop Auto Play' : '▶ Auto Play'}
          </button>

          <MultiplayerFeed gameSlug={slug}/>
        </div>

        <BetPanel bet={bet} onBetChange={setBet}
          onPlay={spin} loading={spinning} user={user}
          playLabel="Spin! 🎰" minBet={0.1} maxBet={5000}
          showAutoCashout={false}/>
      </div>
    </div>
  );
}
