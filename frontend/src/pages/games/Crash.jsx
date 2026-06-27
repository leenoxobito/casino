import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import BetPanel from '../../components/game/BetPanel';
import MultiplayerFeed from '../../components/game/MultiplayerFeed';
import toast from 'react-hot-toast';
import './Crash.css';

const HISTORY_SIZE = 10;

export default function Crash() {
  const { user, updateBalance } = useAuth();
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const [bet, setBet] = useState(1.00);
  const [autoCashout, setAutoCashout] = useState(2.00);
  const [phase, setPhase] = useState('idle'); // idle | betting | flying | crashed
  const [multiplier, setMultiplier] = useState(1.00);
  const [crashPoint, setCrashPoint] = useState(null);
  const [cashedOut, setCashedOut] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeBet, setActiveBet] = useState(null);
  const phaseRef = useRef('idle');
  const multiplierRef = useRef(1.00);
  const startTimeRef = useRef(null);

  // Canvas drawing
  const drawChart = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const m = multiplierRef.current;
    const crashed = phaseRef.current === 'crashed';

    // Background grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo(i * W / 10, 0); ctx.lineTo(i * W / 10, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * H / 10); ctx.lineTo(W, i * H / 10); ctx.stroke();
    }

    // Curve
    const pts = [];
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mv = 1 + (m - 1) * t * t;
      const x = t * W;
      const y = H - ((mv - 1) / Math.max(m - 1, 0.01)) * H * 0.85;
      pts.push({ x, y });
    }

    // Gradient fill
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, crashed ? 'rgba(239,68,68,0.3)' : 'rgba(0,231,1,0.3)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.moveTo(0, H);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = crashed ? '#ef4444' : '#00e701';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Dot at end
    const last = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(last.x, last.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = crashed ? '#ef4444' : '#00e701';
    ctx.fill();
  }, []);

  const runAnimation = useCallback((targetCrash, betAmount, autoCO, resolve) => {
    phaseRef.current = 'flying';
    setPhase('flying');
    startTimeRef.current = Date.now();
    let cashedOutAt = null;

    const tick = () => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const m = parseFloat(Math.pow(Math.E, 0.00006 * elapsed * 1000).toFixed(2));
      multiplierRef.current = m;
      setMultiplier(m);

      // Auto cashout
      if (!cashedOutAt && m >= autoCO) {
        cashedOutAt = m;
        setCashedOut(m);
        toast.success(`🚀 Cashed out at ${m}x! +$${(betAmount * m).toFixed(2)}`);
      }

      if (m >= targetCrash) {
        multiplierRef.current = targetCrash;
        setMultiplier(targetCrash);
        phaseRef.current = 'crashed';
        setPhase('crashed');
        drawChart();
        setHistory(h => [{ value: targetCrash, win: !!cashedOutAt }, ...h].slice(0, HISTORY_SIZE));
        resolve({ cashedOut: cashedOutAt, crashPoint: targetCrash });
        return;
      }

      drawChart();
      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
  }, [drawChart]);

  const play = async () => {
    if (!user || loading) return;
    setLoading(true);
    setCashedOut(null);
    setCrashPoint(null);
    setActiveBet(bet);

    // Countdown
    setPhase('betting');
    await new Promise(r => setTimeout(r, 1500));

    try {
      const res = await api.post('/games/crash/play', { bet_amount: bet });
      const { payout, multiplier: m, outcome, newBalance, gameData } = res.data;
      updateBalance(newBalance);

      const target = gameData?.crashPoint || m || 1.5;
      setCrashPoint(target);
      multiplierRef.current = 1;
      setMultiplier(1);

      await new Promise(resolve => runAnimation(target, bet, autoCashout, resolve));

      if (outcome === 'win') {
        toast.success(`💰 Won $${payout.toFixed(2)}!`);
      } else if (!cashedOut) {
        toast.error(`💥 Crashed at ${target}x!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
      setPhase('idle');
    } finally {
      setLoading(false);
      setTimeout(() => { setPhase('idle'); multiplierRef.current = 1; setMultiplier(1); }, 3000);
    }
  };

  useEffect(() => {
    drawChart();
    return () => cancelAnimationFrame(animRef.current);
  }, [drawChart]);

  const multiplierColor = phase === 'crashed' ? '#ef4444' : phase === 'flying' ? '#00e701' : '#f5c518';

  return (
    <div className="crash-page">
      <div className="crash-layout">
        <div className="crash-left">
          {/* History */}
          <div className="crash-history">
            {history.map((h, i) => (
              <span key={i} className={`ch-chip ${h.value >= 2 ? 'big' : h.value >= 1.5 ? 'med' : 'low'}`}>
                {h.value.toFixed(2)}×
              </span>
            ))}
          </div>

          {/* Canvas */}
          <div className="crash-canvas-wrap">
            <canvas ref={canvasRef} width={700} height={380} className="crash-canvas"/>
            <div className="crash-overlay">
              <AnimatePresence mode="wait">
                {phase === 'idle' && (
                  <motion.div key="idle" className="crash-status idle"
                    initial={{opacity:0}} animate={{opacity:1}}>
                    <div className="cs-icon">🚀</div>
                    <div className="cs-label">Place your bet to start</div>
                  </motion.div>
                )}
                {phase === 'betting' && (
                  <motion.div key="betting" className="crash-status betting"
                    initial={{opacity:0,scale:.8}} animate={{opacity:1,scale:1}}>
                    <div className="cs-label">Starting in...</div>
                    <div className="cs-countdown">1</div>
                  </motion.div>
                )}
                {phase === 'flying' && (
                  <motion.div key="flying" className="crash-multiplier"
                    initial={{scale:.5,opacity:0}} animate={{scale:1,opacity:1}}>
                    <div className="cm-value" style={{color: multiplierColor}}>
                      {multiplier.toFixed(2)}×
                    </div>
                    {cashedOut && (
                      <div className="cm-cashed">✅ Cashed out at {cashedOut.toFixed(2)}×</div>
                    )}
                  </motion.div>
                )}
                {phase === 'crashed' && (
                  <motion.div key="crashed" className="crash-status crashed"
                    initial={{scale:1.5,opacity:0}} animate={{scale:1,opacity:1}}>
                    <div className="cs-icon">💥</div>
                    <div className="cs-crashed-val">{multiplier.toFixed(2)}×</div>
                    <div className="cs-label">CRASHED</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <MultiplayerFeed gameSlug="crash"/>
        </div>

        {/* Bet Panel */}
        <div className="crash-right">
          <BetPanel
            bet={bet} onBetChange={setBet}
            onPlay={play} loading={loading} user={user}
            showAutoCashout={true}
            autoCashout={autoCashout} onAutoCashoutChange={setAutoCashout}
            disabled={phase === 'flying' || phase === 'betting'}
            playLabel={phase === 'flying' ? `Flying... ${multiplier.toFixed(2)}×` : 'Launch 🚀'}
            minBet={0.10} maxBet={5000}
          />
        </div>
      </div>
    </div>
  );
}
