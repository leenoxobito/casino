import React, { useEffect, useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';
import './MultiplayerFeed.css';

export default function MultiplayerFeed({ gameSlug }) {
  const { socket } = useSocket();
  const [bets, setBets] = useState([]);

  useEffect(() => {
    if (!socket) return;
    const handler = (data) => {
      if (!gameSlug || data.game === gameSlug || !data.game) {
        setBets(prev => [data, ...prev].slice(0, 12));
      }
    };
    socket.on('bet:feed', handler);
    return () => socket.off('bet:feed', handler);
  }, [socket, gameSlug]);

  if (bets.length === 0) return null;

  return (
    <div className="mp-feed">
      <div className="mp-feed-header">
        <span className="mp-live-dot"/>
        <span>Live Bets</span>
      </div>
      <div className="mp-list">
        <AnimatePresence initial={false}>
          {bets.map((b, i) => (
            <motion.div key={i} className="mp-row"
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span className="mp-user">{b.username || '🎰 Player'}</span>
              <span className="mp-bet">${parseFloat(b.bet || 0).toFixed(2)}</span>
              <span className={`mp-result ${b.outcome === 'win' ? 'win' : 'loss'}`}>
                {b.outcome === 'win' ? `+$${parseFloat(b.payout || 0).toFixed(2)}` : 'Loss'}
              </span>
              <span className="mp-multi">{b.multiplier || '—'}×</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
