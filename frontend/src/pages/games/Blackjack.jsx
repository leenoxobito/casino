import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import BetPanel from '../../components/game/BetPanel';
import MultiplayerFeed from '../../components/game/MultiplayerFeed';
import toast from 'react-hot-toast';
import './Blackjack.css';

const SUITS = ['♠','♥','♦','♣'];
const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const RED_SUITS = new Set(['♥','♦']);

function makeDeck() {
  const deck = [];
  for (const suit of SUITS) for (const rank of RANKS) deck.push({ suit, rank });
  return deck.sort(() => Math.random() - .5);
}

function cardValue(rank) {
  if (['J','Q','K'].includes(rank)) return 10;
  if (rank === 'A') return 11;
  return parseInt(rank);
}

function handTotal(hand) {
  let total = 0, aces = 0;
  for (const c of hand) { total += cardValue(c.rank); if (c.rank === 'A') aces++; }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

function Card({ card, hidden = false, delay = 0 }) {
  const red = !hidden && RED_SUITS.has(card?.suit);
  return (
    <motion.div className={`bj-card ${hidden ? 'hidden' : ''} ${red ? 'red' : ''}`}
      initial={{ y: -60, opacity: 0, rotateY: 90 }}
      animate={{ y: 0, opacity: 1, rotateY: 0 }}
      transition={{ delay, type: 'spring', stiffness: 200, damping: 20 }}>
      {hidden ? (
        <div className="card-back">🂠</div>
      ) : (
        <>
          <div className="card-corner tl"><span>{card.rank}</span><span>{card.suit}</span></div>
          <div className="card-center">{card.suit}</div>
          <div className="card-corner br"><span>{card.rank}</span><span>{card.suit}</span></div>
        </>
      )}
    </motion.div>
  );
}

export default function Blackjack() {
  const { user, updateBalance } = useAuth();
  const [bet, setBet] = useState(5);
  const [phase, setPhase] = useState('idle'); // idle | player | dealer | done
  const [deck, setDeck] = useState([]);
  const [playerHand, setPlayerHand] = useState([]);
  const [dealerHand, setDealerHand] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const deal = async () => {
    if (!user || loading) return;
    setLoading(true);
    setResult(null);
    const newDeck = makeDeck();
    const ph = [newDeck.pop(), newDeck.pop()];
    const dh = [newDeck.pop(), newDeck.pop()];
    setDeck(newDeck);
    setPlayerHand(ph);
    setDealerHand(dh);
    setPhase('player');
    setLoading(false);

    // Check blackjack
    if (handTotal(ph) === 21) {
      setTimeout(() => endGame([...ph], [...dh], newDeck, 'player_bj'), 600);
    }
  };

  const hit = () => {
    if (phase !== 'player') return;
    const newDeck = [...deck];
    const card = newDeck.pop();
    const newHand = [...playerHand, card];
    setDeck(newDeck);
    setPlayerHand(newHand);
    if (handTotal(newHand) > 21) endGame(newHand, dealerHand, newDeck, 'bust');
  };

  const stand = () => {
    if (phase !== 'player') return;
    dealerPlay([...playerHand], [...dealerHand], [...deck]);
  };

  const doubleDown = () => {
    if (phase !== 'player' || playerHand.length !== 2) return;
    const newDeck = [...deck];
    const card = newDeck.pop();
    const newHand = [...playerHand, card];
    setDeck(newDeck);
    setPlayerHand(newHand);
    if (handTotal(newHand) > 21) endGame(newHand, dealerHand, newDeck, 'bust');
    else dealerPlay(newHand, [...dealerHand], newDeck);
  };

  const dealerPlay = async (ph, dh, dk) => {
    setPhase('dealer');
    let hand = [...dh], d = [...dk];
    while (handTotal(hand) < 17) {
      await new Promise(r => setTimeout(r, 600));
      hand = [...hand, d.pop()];
      setDealerHand([...hand]);
      setDeck([...d]);
    }
    endGame(ph, hand, d, 'normal');
  };

  const endGame = (ph, dh, dk, mode) => {
    const pt = handTotal(ph), dt = handTotal(dh);
    let outcome, payout, label;

    if (mode === 'player_bj') {
      outcome = 'win'; payout = bet * 2.5; label = '🃏 BLACKJACK! 2.5×';
    } else if (mode === 'bust') {
      outcome = 'loss'; payout = 0; label = '💥 Bust!';
    } else if (dt > 21) {
      outcome = 'win'; payout = bet * 2; label = '🎉 Dealer Bust! You Win!';
    } else if (pt > dt) {
      outcome = 'win'; payout = bet * 2; label = '✅ You Win!';
    } else if (pt === dt) {
      outcome = 'push'; payout = bet; label = '🤝 Push — Bet Returned';
    } else {
      outcome = 'loss'; payout = 0; label = '❌ Dealer Wins';
    }

    setResult({ outcome, payout, label, playerTotal: pt, dealerTotal: handTotal(dh) });
    setPhase('done');
    if (outcome === 'win') { updateBalance(b => b + payout); toast.success(`${label} +$${payout.toFixed(2)}`); }
    else if (outcome === 'push') { updateBalance(b => b + payout); toast(`${label}`); }
    else toast.error(label);
  };

  const playerTotal = handTotal(playerHand);
  const dealerVisible = phase === 'done' || phase === 'dealer' ? handTotal(dealerHand) : handTotal([dealerHand[0]].filter(Boolean));

  return (
    <div className="bj-page">
      <div className="bj-layout">
        <div className="bj-left">
          <div className="bj-table">
            {/* Dealer */}
            <div className="bj-side dealer-side">
              <div className="bj-side-label">
                Dealer {phase !== 'idle' && phase !== 'player' ? <span className="hand-total">{handTotal(dealerHand)}</span> : ''}
              </div>
              <div className="bj-hand">
                <AnimatePresence>
                  {dealerHand.map((card, i) => (
                    <Card key={i} card={card} hidden={i === 1 && phase === 'player'} delay={i * 0.15}/>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            {/* Result */}
            <AnimatePresence>
              {result && (
                <motion.div className={`bj-result ${result.outcome}`}
                  initial={{scale:0,opacity:0}} animate={{scale:1,opacity:1}} exit={{opacity:0}}>
                  <div className="bjr-label">{result.label}</div>
                  {result.payout > 0 && <div className="bjr-payout">+${result.payout.toFixed(2)}</div>}
                  <div className="bjr-totals">Player: {result.playerTotal} | Dealer: {result.dealerTotal}</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Player */}
            <div className="bj-side player-side">
              <div className="bj-side-label">
                You {playerHand.length > 0 && <span className={`hand-total ${playerTotal > 21 ? 'bust' : playerTotal === 21 ? 'bj' : ''}`}>{playerTotal}</span>}
              </div>
              <div className="bj-hand">
                <AnimatePresence>
                  {playerHand.map((card, i) => (
                    <Card key={i} card={card} delay={i * 0.15}/>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            {/* Action buttons */}
            {phase === 'player' && (
              <motion.div className="bj-actions" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}>
                <button className="bj-btn hit" onClick={hit}>Hit</button>
                <button className="bj-btn stand" onClick={stand}>Stand</button>
                {playerHand.length === 2 && <button className="bj-btn double" onClick={doubleDown}>Double</button>}
              </motion.div>
            )}
          </div>

          <MultiplayerFeed gameSlug="blackjack-classic"/>
        </div>

        <BetPanel bet={bet} onBetChange={setBet}
          onPlay={phase === 'idle' || phase === 'done' ? deal : undefined}
          loading={loading} user={user}
          playLabel={phase === 'done' ? 'Deal Again' : 'Deal Cards 🃏'}
          disabled={phase === 'player' || phase === 'dealer'}
          minBet={1} maxBet={5000}/>
      </div>
    </div>
  );
}
