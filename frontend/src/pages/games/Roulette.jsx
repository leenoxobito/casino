import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import BetPanel from '../../components/game/BetPanel';
import MultiplayerFeed from '../../components/game/MultiplayerFeed';
import toast from 'react-hot-toast';
import './Roulette.css';

const NUMBERS = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED_NUMS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const numColor = n => n === 0 ? 'green' : RED_NUMS.has(n) ? 'red' : 'black';

const BET_TYPES = [
  { id:'red',   label:'Red',   payout:2 },
  { id:'black', label:'Black', payout:2 },
  { id:'even',  label:'Even',  payout:2 },
  { id:'odd',   label:'Odd',   payout:2 },
  { id:'low',   label:'1-18',  payout:2 },
  { id:'high',  label:'19-36', payout:2 },
  { id:'1st12', label:'1st 12',payout:3 },
  { id:'2nd12', label:'2nd 12',payout:3 },
  { id:'3rd12', label:'3rd 12',payout:3 },
];

function checkWin(betType, result) {
  if (result === 0 && betType !== '0') return false;
  if (betType === 'red')   return RED_NUMS.has(result);
  if (betType === 'black') return result > 0 && !RED_NUMS.has(result);
  if (betType === 'even')  return result > 0 && result % 2 === 0;
  if (betType === 'odd')   return result % 2 === 1;
  if (betType === 'low')   return result >= 1 && result <= 18;
  if (betType === 'high')  return result >= 19 && result <= 36;
  if (betType === '1st12') return result >= 1 && result <= 12;
  if (betType === '2nd12') return result >= 13 && result <= 24;
  if (betType === '3rd12') return result >= 25 && result <= 36;
  if (betType === '0')     return result === 0;
  return parseInt(betType) === result;
}

export default function Roulette() {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [selectedBet, setSelectedBet] = useState('red');
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [wheelRot, setWheelRot] = useState(0);
  const [history, setHistory] = useState([]);

  const spin = async () => {
    if (!user || spinning) return;
    setSpinning(true);
    setResult(null);

    try {
      const res = await api.post('/games/roulette-european/play', { bet_amount: bet });
      const { outcome, payout, newBalance } = res.data;
      const resultNum = NUMBERS[Math.floor(Math.random() * NUMBERS.length)];

      // Find angle for result number on wheel
      const idx = NUMBERS.indexOf(resultNum);
      const segAngle = 360 / NUMBERS.length;
      const targetAngle = idx * segAngle;
      const spins = 5;
      const finalRot = wheelRot + spins * 360 + (360 - targetAngle);

      setWheelRot(finalRot);

      setTimeout(() => {
        updateBalance(newBalance);
        const win = checkWin(selectedBet, resultNum);
        const betInfo = BET_TYPES.find(b => b.id === selectedBet);
        const actualPayout = win ? bet * (betInfo?.payout || 2) : 0;

        setResult({ number: resultNum, color: numColor(resultNum), win, payout: actualPayout });
        setHistory(h => [{ number: resultNum, color: numColor(resultNum) }, ...h].slice(0, 15));
        if (win) toast.success(`🎉 ${resultNum} ${numColor(resultNum).toUpperCase()}! Won $${actualPayout.toFixed(2)}`);
        else toast.error(`${resultNum} ${numColor(resultNum).toUpperCase()} — Lost`);
        setSpinning(false);
      }, 4000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
      setSpinning(false);
    }
  };

  const betControls = (
    <div className="roulette-bet-types">
      <label className="bp-label">Bet Type</label>
      <div className="rbt-grid">
        {BET_TYPES.map(b => (
          <button key={b.id} className={`rbt-btn ${selectedBet===b.id?'active':''} ${b.id}`}
            onClick={() => setSelectedBet(b.id)}>
            <span>{b.label}</span>
            <span className="rbt-payout">{b.payout}×</span>
          </button>
        ))}
      </div>
      {/* Number bet */}
      <div className="rbt-number-row">
        <span className="bp-label">Or pick a number (35×)</span>
        <div className="rbt-numbers">
          <button className={`rbt-num green ${selectedBet==='0'?'active':''}`} onClick={()=>setSelectedBet('0')}>0</button>
          {Array.from({length:36},(_,i)=>i+1).map(n=>(
            <button key={n} className={`rbt-num ${numColor(n)} ${selectedBet===String(n)?'active':''}`}
              onClick={()=>setSelectedBet(String(n))}>{n}</button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="roulette-page">
      <div className="roulette-layout">
        <div className="roulette-left">
          {/* History */}
          <div className="roulette-history">
            {history.map((h,i)=>(
              <span key={i} className={`rh-chip ${h.color}`}>{h.number}</span>
            ))}
          </div>

          {/* Wheel */}
          <div className="roulette-wheel-wrap">
            <div className="wheel-container">
              <motion.div className="wheel"
                animate={{ rotate: wheelRot }}
                transition={{ duration: 4, ease: [0.17, 0.67, 0.12, 1.0] }}>
                {NUMBERS.map((n, i) => {
                  const angle = (i / NUMBERS.length) * 360;
                  const color = numColor(n);
                  return (
                    <div key={i} className={`wheel-segment ${color}`}
                      style={{ transform: `rotate(${angle}deg)`, transformOrigin: '50% 100%' }}>
                      <span className="seg-number">{n}</span>
                    </div>
                  );
                })}
              </motion.div>
              {/* Ball indicator */}
              <div className="wheel-center">
                <div className="wheel-hub">🎯</div>
              </div>
              <div className="wheel-pointer">▼</div>
            </div>

            {/* Result overlay */}
            <AnimatePresence>
              {result && !spinning && (
                <motion.div className={`roulette-result ${result.win ? 'win' : 'loss'}`}
                  initial={{scale:0,opacity:0}} animate={{scale:1,opacity:1}} exit={{opacity:0}}>
                  <div className={`rr-number ${result.color}`}>{result.number}</div>
                  <div className="rr-label">{result.win ? `✅ Won $${result.payout.toFixed(2)}` : '❌ Lost'}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <MultiplayerFeed gameSlug="roulette-european"/>
        </div>

        <div className="roulette-right">
          <BetPanel bet={bet} onBetChange={setBet}
            onPlay={spin} loading={spinning} user={user}
            extraControls={betControls}
            playLabel="Spin! 🎡" minBet={0.1} maxBet={5000}/>
        </div>
      </div>
    </div>
  );
}
