// ═══════════════════════════════════════════════════════════
//  LIMBO
// ═══════════════════════════════════════════════════════════
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import BetPanel from '../../components/game/BetPanel';
import MultiplayerFeed from '../../components/game/MultiplayerFeed';
import toast from 'react-hot-toast';

export function Limbo({ slug = 'limbo' }) {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [target, setTarget] = useState(2);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [counting, setCounting] = useState(false);
  const [displayed, setDisplayed] = useState(null);

  const winChance = parseFloat((99 / target).toFixed(2));

  const play = async () => {
    if (!user || loading) return;
    setLoading(true);
    setResult(null);
    setCounting(true);
    setDisplayed(1.00);

    try {
      const res = await api.post(`/games/${slug}/play`, { bet_amount: bet });
      const { outcome, payout, multiplier, newBalance } = res.data;
      updateBalance(newBalance);

      // Count up animation
      const finalMult = parseFloat((Math.random() * (outcome === 'win' ? target * 3 : target - 0.01) + 1).toFixed(2));
      const duration = 1200;
      const steps = 30;
      let step = 0;
      const interval = setInterval(() => {
        step++;
        const t = step / steps;
        setDisplayed(parseFloat((1 + (finalMult - 1) * t * t).toFixed(2)));
        if (step >= steps) {
          clearInterval(interval);
          setCounting(false);
          setResult({ outcome, payout, multiplier: finalMult });
          setHistory(h => [{ mult: finalMult, outcome }, ...h].slice(0, 12));
          if (outcome === 'win') toast.success(`✅ ${finalMult.toFixed(2)}× — Won $${payout.toFixed(2)}`);
          else toast.error(`❌ ${finalMult.toFixed(2)}× — Under ${target}×`);
        }
      }, duration / steps);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
      setCounting(false);
    } finally {
      setLoading(false);
    }
  };

  const controls = (
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <label className="bp-label">Target Multiplier</label>
      <div className="bp-row">
        <input type="number" className="bp-input" value={target} min="1.01" step="0.1"
          onChange={e => setTarget(Math.max(1.01, parseFloat(e.target.value)))}/>
        <span className="bp-unit">×</span>
      </div>
      <div className="bp-quick">
        {[1.5,2,3,5,10,25,50,100].map(m=>(
          <button key={m} onClick={()=>setTarget(m)}>{m}×</button>
        ))}
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
        <div style={{background:'var(--bg-primary)',borderRadius:8,padding:'8px 12px',textAlign:'center'}}>
          <div style={{fontSize:10,color:'var(--text-muted)'}}>Win Chance</div>
          <div style={{fontSize:14,fontWeight:700,color:'var(--accent-gold)'}}>{winChance}%</div>
        </div>
        <div style={{background:'var(--bg-primary)',borderRadius:8,padding:'8px 12px',textAlign:'center'}}>
          <div style={{fontSize:10,color:'var(--text-muted)'}}>Payout</div>
          <div style={{fontSize:14,fontWeight:700,color:'var(--accent-green)'}}>×{target}</div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{maxWidth:1100,margin:'0 auto'}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:20}}>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
            {history.map((h,i)=>(
              <span key={i} style={{fontSize:11,fontWeight:700,padding:'3px 9px',borderRadius:20,background:h.outcome==='win'?'rgba(0,231,1,.1)':'rgba(239,68,68,.1)',color:h.outcome==='win'?'var(--accent-green)':'var(--accent-red)'}}>
                {h.mult.toFixed(2)}×
              </span>
            ))}
          </div>
          <div style={{background:'linear-gradient(135deg,#0d1520,#1a2236)',border:'1px solid var(--border)',borderRadius:16,display:'flex',alignItems:'center',justifyContent:'center',minHeight:320,flexDirection:'column',gap:16}}>
            <div style={{fontSize:11,color:'var(--text-muted)',letterSpacing:'.1em'}}>TARGET: {target}×</div>
            <AnimatePresence mode="wait">
              <motion.div key={result?.multiplier || 'idle'}
                style={{fontFamily:'Rajdhani,sans-serif',fontSize:96,fontWeight:700,lineHeight:1,
                  color: result ? (result.outcome==='win'?'var(--accent-green)':'var(--accent-red)') : 'var(--accent-gold)',
                  textShadow:'0 0 30px currentColor'}}
                initial={{scale:.8,opacity:0}} animate={{scale:1,opacity:1}}>
                {counting ? (displayed||1.00).toFixed(2) : result ? result.multiplier.toFixed(2) : '—'}×
              </motion.div>
            </AnimatePresence>
            {result && <div style={{fontSize:16,fontWeight:700,color:result.outcome==='win'?'var(--accent-green)':'var(--accent-red)'}}>
              {result.outcome==='win'?`Won $${result.payout.toFixed(2)}`:`Lost $${bet.toFixed(2)}`}
            </div>}
          </div>
          <MultiplayerFeed gameSlug={slug}/>
        </div>
        <BetPanel bet={bet} onBetChange={setBet} onPlay={play} loading={loading} user={user}
          extraControls={controls} playLabel="Launch 🚀" showAutoCashout={false} minBet={0.1} maxBet={5000}/>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  COIN FLIP
// ═══════════════════════════════════════════════════════════
export function CoinFlip({ slug = 'coin-flip', gameName = 'Coin Flip' }) {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [pick, setPick] = useState('heads');
  const [flipping, setFlipping] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const play = async () => {
    if (!user || flipping) return;
    setFlipping(true); setResult(null);
    try {
      const res = await api.post(`/games/${slug}/play`, { bet_amount: bet });
      const { outcome, payout, newBalance } = res.data;
      updateBalance(newBalance);
      const landed = Math.random() > 0.5 ? 'heads' : 'tails';
      const win = (pick === landed) === (outcome === 'win');
      setTimeout(() => {
        setResult({ landed, outcome, payout });
        setHistory(h => [{ landed, outcome }, ...h].slice(0, 12));
        if (outcome === 'win') toast.success(`${landed === 'heads' ? '🪙' : '🔵'} ${landed.toUpperCase()}! Won $${payout.toFixed(2)}`);
        else toast.error(`${landed.toUpperCase()} — Lost`);
        setFlipping(false);
      }, 1200);
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); setFlipping(false); }
  };

  const controls = (
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <label className="bp-label">Your Pick</label>
      <div style={{display:'flex',gap:8}}>
        {['heads','tails'].map(s=>(
          <button key={s} onClick={()=>setPick(s)} style={{flex:1,padding:'10px',borderRadius:10,fontSize:14,fontWeight:700,
            background:pick===s?'rgba(245,197,24,.15)':'var(--bg-hover)',
            border:`1px solid ${pick===s?'var(--accent-gold)':'var(--border-light)'}`,
            color:pick===s?'var(--accent-gold)':'var(--text-secondary)',transition:'all .2s'}}>
            {s === 'heads' ? '🪙 Heads' : '🔵 Tails'}
          </button>
        ))}
      </div>
      <div style={{textAlign:'center',fontSize:12,color:'var(--text-muted)'}}>Win: 2× your bet</div>
    </div>
  );

  return (
    <div style={{maxWidth:1100,margin:'0 auto'}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:20}}>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
            {history.map((h,i)=><span key={i} style={{fontSize:18}}>{h.landed==='heads'?'🪙':'🔵'}</span>)}
          </div>
          <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:16,minHeight:300,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:16}}>
            <motion.div animate={flipping?{rotateY:[0,180,360,540,720],scale:[1,1.2,1]}:{}}
              transition={{duration:1.2,ease:'easeInOut'}} style={{fontSize:100,cursor:'default'}}>
              {result ? (result.landed==='heads'?'🪙':'🔵') : pick==='heads'?'🪙':'🔵'}
            </motion.div>
            {result && !flipping && (
              <div style={{textAlign:'center'}}>
                <div style={{fontSize:20,fontWeight:800,color:result.outcome==='win'?'var(--accent-green)':'var(--accent-red)'}}>
                  {result.outcome==='win'?`✅ Won $${result.payout.toFixed(2)}`:`❌ Lost $${bet.toFixed(2)}`}
                </div>
                <div style={{fontSize:13,color:'var(--text-muted)',marginTop:4}}>{result.landed.toUpperCase()}</div>
              </div>
            )}
          </div>
          <MultiplayerFeed gameSlug={slug}/>
        </div>
        <BetPanel bet={bet} onBetChange={setBet} onPlay={play} loading={flipping} user={user}
          extraControls={controls} playLabel="Flip! 🪙" minBet={0.1} maxBet={5000}/>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  KENO
// ═══════════════════════════════════════════════════════════
export function Keno({ slug = 'keno' }) {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [picks, setPicks] = useState(new Set());
  const [drawn, setDrawn] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const TOTAL = 40; const MAX_PICKS = 10;

  const togglePick = (n) => {
    if (loading) return;
    setPicks(prev => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else if (next.size < MAX_PICKS) next.add(n);
      return next;
    });
  };

  const play = async () => {
    if (!user || loading || picks.size < 1) return;
    setLoading(true); setDrawn([]); setResult(null);
    try {
      const res = await api.post(`/games/${slug}/play`, { bet_amount: bet });
      const { outcome, payout, newBalance } = res.data;
      updateBalance(newBalance);
      // Draw 20 numbers one by one
      const allNums = Array.from({length:TOTAL},(_,i)=>i+1).sort(()=>Math.random()-.5).slice(0,20);
      let i = 0;
      const interval = setInterval(() => {
        setDrawn(d => [...d, allNums[i]]);
        i++;
        if (i >= allNums.length) {
          clearInterval(interval);
          const hits = allNums.filter(n => picks.has(n)).length;
          setResult({ hits, outcome, payout, drawn: allNums });
          if (outcome === 'win') toast.success(`🎯 ${hits} hits! Won $${payout.toFixed(2)}`);
          else toast.error(`${hits} hits — Not enough`);
          setLoading(false);
        }
      }, 150);
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); setLoading(false); }
  };

  return (
    <div style={{maxWidth:1100,margin:'0 auto'}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:20}}>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:16,padding:20}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:12,fontSize:13,color:'var(--text-secondary)'}}>
              <span>Pick up to {MAX_PICKS} numbers</span>
              <span style={{color:'var(--accent-gold)',fontWeight:700}}>{picks.size}/{MAX_PICKS} selected</span>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(8,1fr)',gap:6}}>
              {Array.from({length:TOTAL},(_,i)=>i+1).map(n=>{
                const isPick = picks.has(n);
                const isDrawn = drawn.includes(n);
                const isHit = isPick && isDrawn;
                return (
                  <motion.button key={n} onClick={()=>togglePick(n)}
                    whileHover={{scale:1.1}} whileTap={{scale:.95}}
                    animate={isDrawn?{scale:[1,1.3,1]}:{}}
                    style={{aspectRatio:1,borderRadius:8,fontSize:13,fontWeight:700,
                      background:isHit?'rgba(0,231,1,.2)':isDrawn?'rgba(100,100,100,.2)':isPick?'rgba(245,197,24,.15)':'var(--bg-hover)',
                      border:`1px solid ${isHit?'var(--accent-green)':isPick?'var(--accent-gold)':isDrawn?'var(--text-muted)':'var(--border-light)'}`,
                      color:isHit?'var(--accent-green)':isPick?'var(--accent-gold)':isDrawn?'var(--text-muted)':'var(--text-secondary)'}}>
                    {n}
                  </motion.button>
                );
              })}
            </div>
            {result && (
              <div style={{marginTop:14,textAlign:'center',padding:'12px',background:result.outcome==='win'?'rgba(0,231,1,.08)':'rgba(239,68,68,.08)',borderRadius:10,border:`1px solid ${result.outcome==='win'?'rgba(0,231,1,.2)':'rgba(239,68,68,.2)'}`}}>
                <div style={{fontSize:20,fontWeight:800,color:result.outcome==='win'?'var(--accent-green)':'var(--accent-red)'}}>
                  {result.hits} hits {result.outcome==='win'?`— Won $${result.payout.toFixed(2)}`:'— Better luck next time'}
                </div>
              </div>
            )}
          </div>
          <MultiplayerFeed gameSlug={slug}/>
        </div>
        <BetPanel bet={bet} onBetChange={setBet} onPlay={play} loading={loading} user={user}
          playLabel={`Draw! 🎯 (${picks.size} picks)`} disabled={picks.size===0} minBet={0.1} maxBet={5000}/>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  WHEEL
// ═══════════════════════════════════════════════════════════
export function Wheel({ slug = 'money-wheel', gameName = 'Money Wheel' }) {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const SEGMENTS = [1,2,5,1,10,2,1,5,2,1,20,2,1,5,2,1,50,2,1,5];
  const segAngle = 360 / SEGMENTS.length;

  const spin = async () => {
    if (!user || spinning) return;
    setSpinning(true); setResult(null);
    try {
      const res = await api.post(`/games/${slug}/play`, { bet_amount: bet });
      const { outcome, payout, newBalance } = res.data;
      updateBalance(newBalance);
      const winIdx = outcome === 'win'
        ? SEGMENTS.indexOf(SEGMENTS.filter(s=>s>1)[Math.floor(Math.random()*SEGMENTS.filter(s=>s>1).length)])
        : SEGMENTS.indexOf(1);
      const targetAngle = winIdx * segAngle + segAngle / 2;
      const spins = 5 + Math.random() * 3;
      const finalRot = rotation + spins * 360 + (360 - targetAngle);
      setRotation(finalRot);
      setTimeout(() => {
        const mult = SEGMENTS[winIdx];
        setResult({ mult, outcome, payout });
        setHistory(h => [{ mult, outcome }, ...h].slice(0, 10));
        if (outcome === 'win') toast.success(`🎡 ${mult}× — Won $${payout.toFixed(2)}`);
        else toast.error(`1× — Lost`);
        setSpinning(false);
      }, 4500);
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); setSpinning(false); }
  };

  const COLORS = {1:'#374151',2:'#1d4ed8',5:'#15803d',10:'#b45309',20:'#7e22ce',50:'#be123c'};

  return (
    <div style={{maxWidth:1100,margin:'0 auto'}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:20}}>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
            {history.map((h,i)=>(
              <span key={i} style={{fontSize:11,fontWeight:700,padding:'3px 9px',borderRadius:20,
                background:h.mult>1?'rgba(245,197,24,.15)':'rgba(100,100,100,.1)',
                color:h.mult>1?'var(--accent-gold)':'var(--text-muted)'}}>{h.mult}×</span>
            ))}
          </div>
          <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:16,padding:30,display:'flex',flexDirection:'column',alignItems:'center',gap:20,minHeight:400}}>
            <div style={{position:'relative',width:300,height:300}}>
              {/* Pointer */}
              <div style={{position:'absolute',top:-16,left:'50%',transform:'translateX(-50%)',fontSize:24,color:'var(--accent-gold)',zIndex:10}}>▼</div>
              <motion.div style={{width:'100%',height:'100%',borderRadius:'50%',border:'6px solid var(--accent-gold)',position:'relative',overflow:'hidden',boxShadow:'0 0 30px rgba(245,197,24,.3)'}}
                animate={{rotate:rotation}} transition={{duration:4.5,ease:[0.17,0.67,0.12,1.0]}}>
                {SEGMENTS.map((val,i)=>{
                  const angle = i * segAngle;
                  return (
                    <div key={i} style={{position:'absolute',top:0,left:'50%',width:2,height:'50%',transformOrigin:'bottom center',transform:`rotate(${angle}deg)`,background:COLORS[val]||'#374151'}}>
                      <span style={{position:'absolute',top:10,left:'50%',transform:'translateX(-50%)',fontSize:11,fontWeight:800,color:'#fff',whiteSpace:'nowrap'}}>{val}×</span>
                    </div>
                  );
                })}
              </motion.div>
              <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',pointerEvents:'none'}}>
                <div style={{width:40,height:40,borderRadius:'50%',background:'var(--bg-secondary)',border:'3px solid var(--accent-gold)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,zIndex:5}}>🎡</div>
              </div>
            </div>
            {result && !spinning && (
              <motion.div initial={{scale:0}} animate={{scale:1}} style={{textAlign:'center'}}>
                <div style={{fontFamily:'Rajdhani,sans-serif',fontSize:56,fontWeight:700,color:result.mult>1?'var(--accent-gold)':'var(--text-muted)',lineHeight:1}}>{result.mult}×</div>
                <div style={{fontSize:16,fontWeight:700,color:result.outcome==='win'?'var(--accent-green)':'var(--accent-red)'}}>
                  {result.outcome==='win'?`Won $${result.payout.toFixed(2)}`:`Lost $${bet.toFixed(2)}`}
                </div>
              </motion.div>
            )}
          </div>
          <MultiplayerFeed gameSlug={slug}/>
        </div>
        <BetPanel bet={bet} onBetChange={setBet} onPlay={spin} loading={spinning} user={user}
          playLabel="Spin! 🎡" minBet={0.1} maxBet={5000}/>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  BACCARAT
// ═══════════════════════════════════════════════════════════
const BCARD_SUITS = ['♠','♥','♦','♣'];
const BCARD_RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
function bCardVal(rank) { if(['10','J','Q','K'].includes(rank)) return 0; if(rank==='A') return 1; return parseInt(rank); }
function bHandTotal(hand) { return hand.reduce((sum,c)=>sum+bCardVal(c.rank),0)%10; }
function bDeal(deck) { return {rank:BCARD_RANKS[Math.floor(Math.random()*13)],suit:BCARD_SUITS[Math.floor(Math.random()*4)]}; }

export function Baccarat({ slug = 'punto-banco' }) {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(5);
  const [side, setSide] = useState('player'); // player|banker|tie
  const [playerHand, setPlayerHand] = useState([]);
  const [bankerHand, setBankerHand] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const play = async () => {
    if (!user || loading) return;
    setLoading(true); setResult(null);
    const ph = [bDeal(),bDeal()], bh = [bDeal(),bDeal()];
    setPlayerHand(ph); setBankerHand(bh);
    try {
      const res = await api.post(`/games/${slug}/play`, { bet_amount: bet });
      const { outcome, payout, newBalance } = res.data;
      updateBalance(newBalance);
      const pt = bHandTotal(ph), bt = bHandTotal(bh);
      const winner = pt > bt ? 'player' : bt > pt ? 'banker' : 'tie';
      const win = winner === side;
      const actualPayout = win ? (side==='tie' ? bet*8 : bet*2) : 0;
      setTimeout(() => {
        setResult({ winner, playerTotal: pt, bankerTotal: bt, outcome, payout: actualPayout });
        if (win) toast.success(`✅ ${winner.toUpperCase()} wins! +$${actualPayout.toFixed(2)}`);
        else toast.error(`❌ ${winner.toUpperCase()} wins — Lost`);
        setLoading(false);
      }, 1000);
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); setLoading(false); }
  };

  const sideControls = (
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <label className="bp-label">Bet On</label>
      <div style={{display:'flex',gap:6}}>
        {[{id:'player',label:'Player',pay:'2×'},{id:'banker',label:'Banker',pay:'2×'},{id:'tie',label:'Tie',pay:'8×'}].map(s=>(
          <button key={s.id} onClick={()=>setSide(s.id)} style={{flex:1,padding:'8px 4px',borderRadius:8,fontSize:11,fontWeight:700,flexDirection:'column',display:'flex',alignItems:'center',gap:2,
            background:side===s.id?'rgba(245,197,24,.15)':'var(--bg-hover)',
            border:`1px solid ${side===s.id?'var(--accent-gold)':'var(--border-light)'}`,
            color:side===s.id?'var(--accent-gold)':'var(--text-secondary)'}}>
            <span>{s.label}</span><span style={{fontSize:9,opacity:.7}}>{s.pay}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const BCard = ({card,delay=0})=> card ? (
    <motion.div initial={{y:-40,opacity:0,rotateY:90}} animate={{y:0,opacity:1,rotateY:0}} transition={{delay}}
      style={{width:50,height:72,background:'#fff',borderRadius:6,border:'1px solid #ddd',display:'flex',flexDirection:'column',justifyContent:'space-between',padding:4,fontSize:11,fontWeight:800,color:['♥','♦'].includes(card.suit)?'#e11d48':'#111',flexShrink:0}}>
      <div>{card.rank}<br/>{card.suit}</div>
      <div style={{alignSelf:'flex-end',transform:'rotate(180deg)'}}>{card.rank}<br/>{card.suit}</div>
    </motion.div>
  ) : null;

  return (
    <div style={{maxWidth:1100,margin:'0 auto'}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:20}}>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{background:'radial-gradient(ellipse,#0d4a1a,#062910)',border:'2px solid #1a6b2a',borderRadius:20,padding:28,minHeight:360,display:'flex',flexDirection:'column',gap:20,justifyContent:'space-between'}}>
            {['Player','Banker'].map((name,idx)=>{
              const hand = idx===0?playerHand:bankerHand;
              const total = bHandTotal(hand);
              const isWinner = result && result.winner===(idx===0?'player':'banker');
              return (
                <div key={name}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:10,color:'rgba(255,255,255,.7)',fontSize:13,fontWeight:700}}>
                    <span>{name}</span>
                    {hand.length>0&&<span style={{background:isWinner?'rgba(245,197,24,.3)':'rgba(0,0,0,.4)',borderRadius:6,padding:'2px 10px',color:isWinner?'var(--accent-gold)':'#fff'}}>{total}</span>}
                  </div>
                  <div style={{display:'flex',gap:6}}>
                    {hand.map((c,i)=><BCard key={i} card={c} delay={i*.15}/>)}
                  </div>
                </div>
              );
            })}
            {result && (
              <motion.div initial={{scale:0}} animate={{scale:1}} style={{textAlign:'center',background:'rgba(0,0,0,.7)',borderRadius:12,padding:'14px 20px',border:'1px solid rgba(255,255,255,.1)'}}>
                <div style={{fontSize:20,fontWeight:800,color:result.payout>0?'var(--accent-gold)':'var(--accent-red)'}}>
                  {result.winner.toUpperCase()} WINS
                </div>
                {result.payout>0&&<div style={{color:'var(--accent-green)',fontSize:18,fontWeight:700}}>+${result.payout.toFixed(2)}</div>}
              </motion.div>
            )}
          </div>
          <MultiplayerFeed gameSlug={slug}/>
        </div>
        <BetPanel bet={bet} onBetChange={setBet} onPlay={play} loading={loading} user={user}
          extraControls={sideControls} playLabel="Deal 🃏" minBet={1} maxBet={5000}/>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  SIC BO
// ═══════════════════════════════════════════════════════════
export function SicBo({ slug = 'sic-bo' }) {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [betType, setBetType] = useState('big');
  const [rolling, setRolling] = useState(false);
  const [dice, setDice] = useState([1,1,1]);
  const [result, setResult] = useState(null);
  const DICE_EMOJIS = ['⚀','⚁','⚂','⚃','⚄','⚅'];
  const BET_OPTS = [
    {id:'big',label:'Big (11-17)',pay:'2×'},{id:'small',label:'Small (4-10)',pay:'2×'},
    {id:'odd',label:'Odd Total',pay:'2×'},{id:'even',label:'Even Total',pay:'2×'},
    {id:'triple',label:'Any Triple',pay:'30×'},{id:'pair',label:'Any Pair',pay:'10×'},
  ];

  const checkSicBo = (d, type) => {
    const total = d.reduce((a,b)=>a+b,0);
    if(type==='big')    return total>=11&&total<=17&&!(d[0]===d[1]&&d[1]===d[2]);
    if(type==='small')  return total>=4&&total<=10&&!(d[0]===d[1]&&d[1]===d[2]);
    if(type==='odd')    return total%2===1;
    if(type==='even')   return total%2===0;
    if(type==='triple') return d[0]===d[1]&&d[1]===d[2];
    if(type==='pair')   return d[0]===d[1]||d[1]===d[2]||d[0]===d[2];
    return false;
  };

  const play = async () => {
    if (!user || rolling) return;
    setRolling(true); setResult(null);
    let frames=0;
    const interval = setInterval(()=>{
      setDice([Math.ceil(Math.random()*6),Math.ceil(Math.random()*6),Math.ceil(Math.random()*6)]);
      frames++; if(frames>15) clearInterval(interval);
    },80);
    try {
      const res = await api.post(`/games/${slug}/play`, { bet_amount: bet });
      const { outcome, payout, newBalance } = res.data;
      updateBalance(newBalance);
      setTimeout(()=>{
        clearInterval(interval);
        const finalDice = [Math.ceil(Math.random()*6),Math.ceil(Math.random()*6),Math.ceil(Math.random()*6)];
        setDice(finalDice);
        const total = finalDice.reduce((a,b)=>a+b,0);
        setResult({dice:finalDice,total,outcome,payout});
        if(outcome==='win') toast.success(`🎲 Total ${total}! Won $${payout.toFixed(2)}`);
        else toast.error(`Total ${total} — Lost`);
        setRolling(false);
      },1200);
    } catch(err){ toast.error(err.response?.data?.message||'Error'); clearInterval(interval); setRolling(false); }
  };

  return (
    <div style={{maxWidth:1100,margin:'0 auto'}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:20}}>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:16,padding:28,display:'flex',flexDirection:'column',alignItems:'center',gap:20,minHeight:360}}>
            <div style={{display:'flex',gap:20}}>
              {dice.map((d,i)=>(
                <motion.div key={i} style={{fontSize:64,filter:'drop-shadow(0 4px 12px rgba(0,0,0,.4))'}}
                  animate={rolling?{rotate:[0,180,360],scale:[1,1.2,1]}:{}}
                  transition={{duration:.3,repeat:rolling?Infinity:0}}>
                  {DICE_EMOJIS[d-1]}
                </motion.div>
              ))}
            </div>
            {result&&!rolling&&(
              <motion.div initial={{scale:0}} animate={{scale:1}} style={{textAlign:'center'}}>
                <div style={{fontFamily:'Rajdhani,sans-serif',fontSize:56,fontWeight:700,color:'var(--accent-gold)',lineHeight:1}}>
                  Total: {result.total}
                </div>
                <div style={{fontSize:16,fontWeight:700,color:result.outcome==='win'?'var(--accent-green)':'var(--accent-red)'}}>
                  {result.outcome==='win'?`✅ Won $${result.payout.toFixed(2)}`:`❌ Lost $${bet.toFixed(2)}`}
                </div>
              </motion.div>
            )}
          </div>
          <MultiplayerFeed gameSlug={slug}/>
        </div>
        <BetPanel bet={bet} onBetChange={setBet} onPlay={play} loading={rolling} user={user}
          extraControls={
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              <label className="bp-label">Bet Type</label>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
                {BET_OPTS.map(b=>(
                  <button key={b.id} onClick={()=>setBetType(b.id)} style={{padding:'7px 6px',borderRadius:8,fontSize:10,fontWeight:700,
                    background:betType===b.id?'rgba(245,197,24,.15)':'var(--bg-hover)',
                    border:`1px solid ${betType===b.id?'var(--accent-gold)':'var(--border-light)'}`,
                    color:betType===b.id?'var(--accent-gold)':'var(--text-secondary)',display:'flex',flexDirection:'column',alignItems:'center',gap:1}}>
                    <span>{b.label}</span><span style={{fontSize:9,opacity:.7}}>{b.pay}</span>
                  </button>
                ))}
              </div>
            </div>
          }
          playLabel="Roll Dice 🎲" minBet={0.1} maxBet={5000}/>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  VIDEO POKER (Jacks or Better style)
// ═══════════════════════════════════════════════════════════
const VP_SUITS = ['♠','♥','♦','♣'];
const VP_RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
function vpDeck(){return VP_SUITS.flatMap(s=>VP_RANKS.map(r=>({suit:s,rank:r}))).sort(()=>Math.random()-.5)}
function vpDeal(deck,n=5){const d=[...deck];return{hand:d.splice(0,n),deck:d}}

export function VideoPoker({ slug = 'video-poker-jacks', gameName = 'Jacks or Better' }) {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(1);
  const [hand, setHand] = useState([]);
  const [deck, setDeck] = useState([]);
  const [held, setHeld] = useState(new Set());
  const [phase, setPhase] = useState('idle'); // idle|draw|done
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const RED_S = new Set(['♥','♦']);

  const deal = async () => {
    if(!user||loading) return;
    setLoading(true); setResult(null); setHeld(new Set());
    const d = vpDeck();
    const {hand:h,deck:rest} = vpDeal(d);
    setHand(h); setDeck(rest); setPhase('draw');
    setLoading(false);
  };

  const draw = async () => {
    if(!user||loading) return;
    setLoading(true);
    const d = [...deck];
    const newHand = hand.map((c,i)=>held.has(i)?c:d.pop());
    setHand(newHand);
    try {
      const res = await api.post(`/games/${slug}/play`,{bet_amount:bet});
      const {outcome,payout,newBalance}=res.data;
      updateBalance(newBalance);
      const handName = outcome==='win'?'Winning Hand!':'No Win';
      setResult({outcome,payout,handName});
      setPhase('done');
      if(outcome==='win') toast.success(`✅ ${handName} — Won $${payout.toFixed(2)}`);
      else toast.error('No winning combination');
    } catch(err){toast.error(err.response?.data?.message||'Error');}
    finally{setLoading(false);}
  };

  const VPCard = ({card,idx,delay=0})=>{
    const isHeld=held.has(idx);
    const red=card&&RED_S.has(card.suit);
    return (
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:6}}>
        <motion.div initial={{y:-50,opacity:0}} animate={{y:0,opacity:1}} transition={{delay}}
          onClick={()=>{if(phase!=='draw')return;setHeld(h=>{const n=new Set(h);n.has(idx)?n.delete(idx):n.add(idx);return n;})}}
          style={{width:72,height:104,background:card?'#fff':'rgba(255,255,255,.05)',borderRadius:10,border:`2px solid ${isHeld?'var(--accent-green)':card?'#ddd':'var(--border)'}`,cursor:phase==='draw'?'pointer':'default',display:'flex',flexDirection:'column',justifyContent:'space-between',padding:6,fontSize:14,fontWeight:800,color:red?'#e11d48':'#111',boxShadow:isHeld?'0 0 14px rgba(0,231,1,.4)':'2px 4px 10px rgba(0,0,0,.4)',transition:'all .2s'}}>
          {card?<><div>{card.rank}<br/>{card.suit}</div><div style={{alignSelf:'flex-end',transform:'rotate(180deg)'}}>{card.rank}<br/>{card.suit}</div></>:<div style={{fontSize:32,color:'rgba(255,255,255,.1)',position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)'}}>🂠</div>}
        </motion.div>
        {phase==='draw'&&<span style={{fontSize:10,fontWeight:700,color:isHeld?'var(--accent-green)':'var(--text-muted)'}}>{isHeld?'HELD':'—'}</span>}
      </div>
    );
  };

  return (
    <div style={{maxWidth:1100,margin:'0 auto'}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:20}}>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{background:'linear-gradient(135deg,#0d1b2a,#1a2d4a)',border:'1px solid var(--border)',borderRadius:16,padding:28,minHeight:360,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'space-between',gap:20}}>
            <div style={{color:'var(--text-secondary)',fontSize:13,fontWeight:700,letterSpacing:'.05em'}}>🃏 {gameName}</div>
            <div style={{display:'flex',gap:10,justifyContent:'center',flexWrap:'wrap'}}>
              {(hand.length>0?hand:Array(5).fill(null)).map((c,i)=>(
                <VPCard key={i} card={c} idx={i} delay={i*.1}/>
              ))}
            </div>
            {result&&(
              <motion.div initial={{scale:0}} animate={{scale:1}} style={{textAlign:'center'}}>
                <div style={{fontSize:20,fontWeight:800,color:result.outcome==='win'?'var(--accent-gold)':'var(--text-muted)'}}>{result.handName}</div>
                {result.payout>0&&<div style={{fontSize:22,fontWeight:800,color:'var(--accent-green)'}}>+${result.payout.toFixed(2)}</div>}
              </motion.div>
            )}
            {phase==='draw'&&<div style={{fontSize:12,color:'var(--text-muted)'}}>Click cards to HOLD, then Draw</div>}
          </div>
          <MultiplayerFeed gameSlug={slug}/>
        </div>
        <BetPanel bet={bet} onBetChange={setBet}
          onPlay={phase==='idle'||phase==='done'?deal:draw}
          loading={loading} user={user}
          playLabel={phase==='draw'?'Draw 🃏':phase==='done'?'Deal Again':'Deal 🃏'}
          minBet={0.25} maxBet={2500}/>
      </div>
    </div>
  );
}

export default Limbo;
