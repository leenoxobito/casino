import React, { useState } from 'react';
import { Minus, Plus, Zap, RotateCcw } from 'lucide-react';
import './BetPanel.css';

export default function BetPanel({
  bet, onBetChange,
  onPlay, loading,
  user,
  autoCashout, onAutoCashoutChange,   // optional
  showAutoCashout = false,
  extraControls = null,               // slot for game-specific controls
  disabled = false,
  playLabel = 'Place Bet',
  minBet = 0.1, maxBet = 5000,
}) {
  const half   = () => onBetChange(v => Math.max(minBet, parseFloat((v / 2).toFixed(2))));
  const double = () => onBetChange(v => Math.min(maxBet, parseFloat((v * 2).toFixed(2))));

  return (
    <div className="bet-panel">
      {/* Bet amount */}
      <div className="bp-section">
        <label className="bp-label">Bet Amount</label>
        <div className="bp-row">
          <button className="bp-adj" onClick={() => onBetChange(v => Math.max(minBet, parseFloat((v - 0.5).toFixed(2))))}>
            <Minus size={14}/>
          </button>
          <input
            type="number" className="bp-input"
            value={bet} min={minBet} max={maxBet} step="0.5"
            onChange={e => onBetChange(Math.max(minBet, parseFloat(e.target.value) || minBet))}
          />
          <button className="bp-adj" onClick={() => onBetChange(v => Math.min(maxBet, parseFloat((v + 0.5).toFixed(2))))}>
            <Plus size={14}/>
          </button>
        </div>
        <div className="bp-quick">
          {[0.5, 1, 5, 10, 50, 100].map(a => (
            <button key={a} onClick={() => onBetChange(a)}>+${a}</button>
          ))}
          <button onClick={half}>½</button>
          <button onClick={double}>2×</button>
        </div>
      </div>

      {/* Auto cashout */}
      {showAutoCashout && (
        <div className="bp-section">
          <label className="bp-label">Auto Cashout At</label>
          <div className="bp-row">
            <input
              type="number" className="bp-input"
              value={autoCashout} min="1.01" step="0.1"
              onChange={e => onAutoCashoutChange(parseFloat(e.target.value) || 2)}
            />
            <span className="bp-unit">×</span>
          </div>
          <div className="bp-quick">
            {[1.5, 2, 3, 5, 10, 50, 100].map(m => (
              <button key={m} onClick={() => onAutoCashoutChange(m)}>{m}×</button>
            ))}
          </div>
        </div>
      )}

      {/* Game-specific controls */}
      {extraControls}

      {/* Balance */}
      {user && (
        <div className="bp-balance">
          <span>Balance</span>
          <strong>${parseFloat(user.balance).toFixed(2)}</strong>
        </div>
      )}

      {/* Play button */}
      <button
        className={`bp-play ${loading ? 'loading' : ''}`}
        onClick={onPlay}
        disabled={loading || !user || disabled}
      >
        {loading
          ? <span className="bp-spinner"/>
          : <><Zap size={18} fill="currentColor"/> {user ? playLabel : 'Log In to Play'}</>
        }
      </button>

      <div className="bp-fair">🔒 Provably Fair RNG</div>
    </div>
  );
}
