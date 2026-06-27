import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../../api';
import Crash from './Crash';
import Dice from './Dice';
import Plinko from './Plinko';
import Mines from './Mines';
import Blackjack from './Blackjack';
import Roulette from './Roulette';
import Slots from './Slots';
import Limbo from './Limbo';
import CoinFlip from './CoinFlip';
import Keno from './Keno';
import VideoPoker from './VideoPoker';
import Wheel from './Wheel';
import Baccarat from './Baccarat';
import SicBo from './SicBo';
import './GameRouter.css';

// Maps slug → { component, props }
const GAME_MAP = {
  // Originals
  'crash':              { component: Crash },
  'rocket-crash':       { component: Crash },
  'dice':               { component: Dice },
  'hi-lo-dice':         { component: Dice },
  'over-under-dice':    { component: Dice },
  'dice-duel':          { component: Dice },
  'plinko':             { component: Plinko },
  'mines':              { component: Mines },
  'treasure-hunt':      { component: Mines },
  'treasure-box':       { component: Mines },
  'limbo':              { component: Limbo },
  'hi-lo':              { component: Limbo },
  'coin-flip':          { component: CoinFlip },
  'keno':               { component: Keno },
  'bingo':              { component: Keno },
  'lucky-number':       { component: Keno },
  'number-prediction':  { component: Keno },
  'color-prediction':   { component: CoinFlip },
  'cash-drop':          { component: CoinFlip },
  'lucky-ball':         { component: CoinFlip },

  // Wheel games
  'money-wheel':        { component: Wheel },
  'lucky-wheel':        { component: Wheel },
  'big-wheel':          { component: Wheel },
  'fortune-wheel':      { component: Wheel },
  'spin-and-win':       { component: Wheel },
  'wheel-of-fortune':   { component: Wheel },
  'spin-race':          { component: Wheel },

  // Sic Bo
  'sic-bo':             { component: SicBo },
  'super-sic-bo':       { component: SicBo },

  // Blackjack variants
  'blackjack-classic':      { component: Blackjack },
  'blackjack-european':     { component: Blackjack },
  'blackjack-atlantic':     { component: Blackjack },
  'blackjack-vegas':        { component: Blackjack },
  'spanish-21':             { component: Blackjack },
  'pontoon':                { component: Blackjack },
  'double-exposure-bj':     { component: Blackjack },
  'multihand-blackjack':    { component: Blackjack },

  // Roulette variants
  'roulette-european':  { component: Roulette },
  'roulette-american':  { component: Roulette },
  'roulette-french':    { component: Roulette },
  'roulette-mini':      { component: Roulette },
  'roulette-auto':      { component: Roulette },

  // Baccarat
  'punto-banco':            { component: Baccarat },
  'mini-baccarat':          { component: Baccarat },
  'baccarat-no-commission': { component: Baccarat },
  'speed-baccarat':         { component: Baccarat },
  'baccarat-squeeze':       { component: Baccarat },

  // Poker — video poker
  'video-poker-jacks':  { component: VideoPoker },
  'deuces-wild':        { component: VideoPoker },
  'joker-poker':        { component: VideoPoker },
  'casino-holdem':      { component: VideoPoker },
  'texas-holdem-ai':    { component: VideoPoker },
  'three-card-poker':   { component: VideoPoker },
  'caribbean-stud':     { component: VideoPoker },
  'ultimate-texas-holdem': { component: VideoPoker },
  'pai-gow-poker':      { component: VideoPoker },
  'let-it-ride':        { component: VideoPoker },
};

// Slots theme mapping
const SLOT_THEMES = {
  // Classic
  'book-of-ra':           { theme: 'egypt',     name: 'Book of Ra' },
  'book-of-dead':         { theme: 'egypt',     name: 'Book of Dead' },
  'starburst':            { theme: 'gems',      name: 'Starburst' },
  'gonzos-quest':         { theme: 'mythology', name: "Gonzo's Quest" },
  'cleopatra':            { theme: 'egypt',     name: 'Cleopatra' },
  'lucky-ladys-charm':    { theme: 'classic',   name: "Lucky Lady's Charm" },
  'fire-joker':           { theme: 'classic',   name: 'Fire Joker' },
  'double-diamond':       { theme: 'classic',   name: 'Double Diamond' },
  'triple-diamond':       { theme: 'classic',   name: 'Triple Diamond' },
  'hot-hot-fruit':        { theme: 'fruit',     name: 'Hot Hot Fruit' },
  // Popular
  'sweet-bonanza':        { theme: 'fruit',     name: 'Sweet Bonanza' },
  'gates-of-olympus':     { theme: 'mythology', name: 'Gates of Olympus' },
  'big-bass-bonanza':     { theme: 'classic',   name: 'Big Bass Bonanza' },
  'wolf-gold':            { theme: 'classic',   name: 'Wolf Gold' },
  'buffalo-king':         { theme: 'classic',   name: 'Buffalo King' },
  'fruit-party':          { theme: 'fruit',     name: 'Fruit Party' },
  'aztec-gold':           { theme: 'egypt',     name: 'Aztec Gold' },
  'legacy-of-dead':       { theme: 'egypt',     name: 'Legacy of Dead' },
  'jammin-jars':          { theme: 'fruit',     name: "Jammin' Jars" },
  'razor-shark':          { theme: 'classic',   name: 'Razor Shark' },
  // Megaways
  'bonanza-megaways':     { theme: 'jackpot',   name: 'Bonanza Megaways' },
  'extra-chilli-megaways':{ theme: 'fruit',     name: 'Extra Chilli Megaways' },
  'buffalo-king-megaways':{ theme: 'classic',   name: 'Buffalo King Megaways' },
  'great-rhino-megaways': { theme: 'classic',   name: 'Great Rhino Megaways' },
  'rainbow-riches-megaways':{ theme: 'classic', name: 'Rainbow Riches Megaways' },
  // High Vol
  'dead-or-alive-2':      { theme: 'classic',   name: 'Dead or Alive 2' },
  'money-train-3':        { theme: 'jackpot',   name: 'Money Train 3' },
  'wanted-dead-or-wild':  { theme: 'classic',   name: 'Wanted Dead or a Wild' },
  'chaos-crew':           { theme: 'classic',   name: 'Chaos Crew' },
  'mental':               { theme: 'classic',   name: 'Mental' },
  // Mythology
  'zeus-vs-hades':        { theme: 'mythology', name: 'Zeus vs Hades' },
  'rise-of-olympus':      { theme: 'mythology', name: 'Rise of Olympus' },
  'medusa':               { theme: 'mythology', name: 'Medusa' },
  'hercules':             { theme: 'mythology', name: 'Hercules' },
  'poseidon':             { theme: 'mythology', name: 'Poseidon' },
  // Asian
  'lucky-neko':           { theme: 'asian',     name: 'Lucky Neko' },
  'dragons-luck':         { theme: 'asian',     name: "Dragon's Luck" },
  'panda-fortune':        { theme: 'asian',     name: 'Panda Fortune' },
  'golden-dragon':        { theme: 'asian',     name: 'Golden Dragon' },
  'prosperity-lion':      { theme: 'asian',     name: 'Prosperity Lion' },
  // Jackpot
  'mega-moolah':          { theme: 'jackpot',   name: 'Mega Moolah' },
  'divine-fortune':       { theme: 'gems',      name: 'Divine Fortune' },
  'hall-of-gods':         { theme: 'mythology', name: 'Hall of Gods' },
  'mega-fortune':         { theme: 'jackpot',   name: 'Mega Fortune' },
  'wowpot':               { theme: 'jackpot',   name: 'WowPot' },
};

export default function GameRouter() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/games/${slug}`)
      .then(r => setGame(r.data.game))
      .catch(() => navigate('/lobby'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return (
    <div className="gr-loading"><span>🎰</span><p>Loading...</p></div>
  );
  if (!game) return null;

  // Determine which component to render
  const mapped = GAME_MAP[slug];
  const slotMapped = SLOT_THEMES[slug];

  let GameComponent = null;
  let gameProps = {};

  if (mapped) {
    GameComponent = mapped.component;
    gameProps = mapped.props || {};
  } else if (slotMapped) {
    GameComponent = Slots;
    gameProps = { theme: slotMapped.theme, gameName: slotMapped.name, slug };
  } else if (game.category === 'slots') {
    GameComponent = Slots;
    gameProps = { theme: 'classic', gameName: game.name, slug };
  } else {
    GameComponent = Slots; // fallback
    gameProps = { theme: 'classic', gameName: game.name, slug };
  }

  return (
    <div className="game-router">
      {/* Back bar */}
      <div className="gr-topbar">
        <button className="gr-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={16}/> Back
        </button>
        <div className="gr-game-info">
          <span className="gr-name">{game.name}</span>
          <span className="gr-provider">{game.provider}</span>
          <span className="gr-rtp">RTP {game.rtp}%</span>
        </div>
        <div className="gr-limits">
          <span>Min ${game.min_bet}</span>
          <span>Max ${game.max_bet}</span>
        </div>
      </div>

      <GameComponent {...gameProps} slug={slug} gameName={game.name}/>
    </div>
  );
}
