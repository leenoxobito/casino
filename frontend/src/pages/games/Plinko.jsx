import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import BetPanel from '../../components/game/BetPanel';
import MultiplayerFeed from '../../components/game/MultiplayerFeed';
import toast from 'react-hot-toast';
import './Plinko.css';

const ROWS = 12;
const MULTIPLIERS = {
  low:    [5.6,2.1,1.1,1,0.5,0.3,0.5,1,1.1,2.1,5.6],
  medium: [13,3,1.3,0.7,0.4,0.3,0.4,0.7,1.3,3,13],
  high:   [29,4,1.5,0.3,0.2,0.2,0.2,0.3,1.5,4,29],
};
const RISK_COLORS = { low:'#22c55e', medium:'#f5c518', high:'#ef4444' };

export default function Plinko() {
  const { user, updateBalance } = useAuth();
  const canvasRef = useRef(null);
  const [bet, setBet] = useState(1);
  const [risk, setRisk] = useState('medium');
  const [dropping, setDropping] = useState(false);
  const [lastSlot, setLastSlot] = useState(null);
  const [history, setHistory] = useState([]);
  const balls = useRef([]);

  const W = 500, H = 420;
  const pegR = 5, ballR = 8;
  const startY = 30;

  const getPegPos = (row, col) => {
    const pegsInRow = row + 3;
    const spacing = W / (pegsInRow + 1);
    const x = spacing * (col + 1);
    const y = startY + row * ((H - startY - 60) / ROWS);
    return { x, y };
  };

  const drawBoard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = '#0d1520';
    ctx.fillRect(0, 0, W, H);

    // Pegs
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col <= row + 2; col++) {
        const { x, y } = getPegPos(row, col);
        ctx.beginPath();
        ctx.arc(x, y, pegR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fill();
      }
    }

    // Buckets
    const mults = MULTIPLIERS[risk];
    const bucketW = W / mults.length;
    mults.forEach((m, i) => {
      const bx = i * bucketW;
      const by = H - 45;
      const isHigh = m >= 5;
      const isMid = m >= 2;
      ctx.fillStyle = isHigh ? 'rgba(245,197,24,0.2)' : isMid ? 'rgba(0,231,1,0.15)' : 'rgba(59,130,246,0.1)';
      ctx.fillRect(bx + 2, by, bucketW - 4, 40);
      ctx.fillStyle = lastSlot === i ? '#f5c518' : isHigh ? '#f5c518' : isMid ? '#22c55e' : '#3b82f6';
      ctx.font = `bold ${m >= 10 ? 10 : 11}px Inter`;
      ctx.textAlign = 'center';
      ctx.fillText(`${m}×`, bx + bucketW / 2, by + 25);
    });

    // Balls
    balls.current.forEach(ball => {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ballR, 0, Math.PI * 2);
      ctx.fillStyle = '#f5c518';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#f5c518';
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }, [risk, lastSlot]);

  useEffect(() => {
    let raf;
    const loop = () => { drawBoard(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [drawBoard]);

  const dropBall = useCallback(async (betAmt) => {
    const mults = MULTIPLIERS[risk];
    // Simulate path
    let col = 0;
    const path = [{ row: -1, x: W / 2, y: 10 }];
    for (let row = 0; row < ROWS; row++) {
      const goRight = Math.random() > 0.5;
      if (goRight) col++;
      const { x, y } = getPegPos(row, col);
      path.push({ row, x, y });
    }
    // Final bucket
    const finalSlot = Math.min(col, mults.length - 1);
    const lastPeg = path[path.length - 1];
    const bucketW = W / mults.length;
    path.push({ row: ROWS, x: finalSlot * bucketW + bucketW / 2, y: H - 25 });

    return new Promise(resolve => {
      let step = 0;
      const ball = { x: W / 2, y: 10 };
      balls.current = [...balls.current, ball];
      const ballIdx = balls.current.length - 1;

      const animate = () => {
        if (step >= path.length - 1) {
          setLastSlot(finalSlot);
          balls.current = balls.current.filter((_, i) => i !== ballIdx);
          resolve(finalSlot);
          return;
        }
        const from = path[step], to = path[step + 1];
        const steps = 18;
        let s = 0;
        const move = () => {
          s++;
          balls.current[ballIdx] = {
            x: from.x + (to.x - from.x) * (s / steps),
            y: from.y + (to.y - from.y) * (s / steps),
          };
          if (s < steps) requestAnimationFrame(move);
          else { step++; requestAnimationFrame(animate); }
        };
        requestAnimationFrame(move);
      };
      requestAnimationFrame(animate);
    });
  }, [risk]);

  const play = async () => {
    if (!user || dropping) return;
    setDropping(true);
    try {
      const res = await api.post('/games/plinko/play', { bet_amount: bet });
      const { outcome, payout, newBalance, gameData } = res.data;
      updateBalance(newBalance);
      const slot = await dropBall(bet);
      const mult = MULTIPLIERS[risk][slot];
      setHistory(h => [{ slot, mult, outcome }, ...h].slice(0, 12));
      if (outcome === 'win') toast.success(`🎯 ${mult}× — Won $${payout.toFixed(2)}!`);
      else toast.error(`${mult}× — Lost $${bet.toFixed(2)}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setDropping(false);
    }
  };

  const riskControls = (
    <div className="plinko-controls">
      <label className="bp-label">Risk Level</label>
      <div className="risk-row">
        {['low','medium','high'].map(r => (
          <button key={r} className={`risk-btn ${risk===r?'active':''}`}
            style={risk===r?{borderColor:RISK_COLORS[r],color:RISK_COLORS[r]}:{}}
            onClick={()=>setRisk(r)}>{r.charAt(0).toUpperCase()+r.slice(1)}</button>
        ))}
      </div>
      <div className="plinko-preview">
        {MULTIPLIERS[risk].map((m,i)=>(
          <span key={i} className="pm-chip" style={{
            background: m>=5?'rgba(245,197,24,.15)':m>=2?'rgba(0,231,1,.1)':'rgba(59,130,246,.1)',
            color: m>=5?'#f5c518':m>=2?'#22c55e':'#3b82f6'
          }}>{m}×</span>
        ))}
      </div>
    </div>
  );

  return (
    <div className="plinko-page">
      <div className="plinko-layout">
        <div className="plinko-left">
          <div className="plinko-history">
            {history.map((h,i)=>(
              <span key={i} className={`ph-chip ${h.mult>=5?'gold':h.mult>=2?'green':'blue'}`}>{h.mult}×</span>
            ))}
          </div>
          <div className="plinko-canvas-wrap">
            <canvas ref={canvasRef} width={W} height={H} className="plinko-canvas"/>
          </div>
          <MultiplayerFeed gameSlug="plinko"/>
        </div>
        <BetPanel bet={bet} onBetChange={setBet} onPlay={play}
          loading={dropping} user={user}
          extraControls={riskControls}
          playLabel="Drop Ball 🎯" minBet={0.1} maxBet={5000}/>
      </div>
    </div>
  );
}
