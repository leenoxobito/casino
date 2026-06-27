import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, Copy, Check } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './Promotions.css';

export default function Promotions() {
  const { user, updateBalance } = useAuth();
  const [promos, setPromos] = useState([]);
  const [code, setCode] = useState('');
  const [depositAmt, setDepositAmt] = useState(100);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    api.get('/promotions').then(r => setPromos(r.data.promotions)).catch(() => {});
  }, []);

  const claimCode = async (promoCode) => {
    if (!user) { toast.error('Please log in to claim bonuses'); return; }
    setLoading(true);
    try {
      const res = await api.post('/promotions/claim', { code: promoCode || code, deposit_amount: depositAmt });
      toast.success(res.data.message);
      if (res.data.newBalance) updateBalance(res.data.newBalance);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to claim');
    } finally { setLoading(false); }
  };

  const copyCode = (c) => {
    navigator.clipboard.writeText(c);
    setCopied(c);
    toast.success('Code copied!');
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="promos-page">
      <div className="promos-header">
        <h1><Gift size={22} /> Promotions</h1>
        <p>Exclusive bonuses, free spins, and VIP rewards for LuxStake players</p>
      </div>

      {/* Promo code input */}
      <div className="code-box">
        <h3>🎟️ Have a promo code?</h3>
        <div className="code-input-row">
          <input placeholder="Enter promo code..." value={code} onChange={e => setCode(e.target.value.toUpperCase())} className="code-input" />
          <input type="number" placeholder="Deposit amount $" value={depositAmt} onChange={e => setDepositAmt(parseFloat(e.target.value))} className="deposit-input" />
          <button className="apply-btn" onClick={() => claimCode()} disabled={loading || !code}>
            {loading ? '...' : 'Apply'}
          </button>
        </div>
      </div>

      {/* Promo cards */}
      <div className="promos-grid">
        {promos.map((p, i) => (
          <motion.div key={p.id} className="promo-card"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <div className="promo-top">
              <div className="promo-graphic">
                <span className="promo-emoji">
                  {p.bonus_type === 'deposit_match' ? '💎' :
                   p.bonus_type === 'free_spins'    ? '🎰' :
                   p.bonus_type === 'cashback'      ? '💸' :
                   p.bonus_type === 'rakeback'      ? '♠️' : '🎁'}
                </span>
              </div>
              <span className="promo-badge" style={{ background: p.badge_color + '22', color: p.badge_color, borderColor: p.badge_color + '44' }}>
                {p.badge}
              </span>
            </div>

            <div className="promo-body">
              <h3>{p.title}</h3>
              <p>{p.description}</p>

              <div className="promo-details">
                {p.bonus_value && (
                  <div className="detail-chip">
                    <span>Bonus</span>
                    <strong style={{ color: p.badge_color }}>
                      {p.bonus_type === 'deposit_match' ? `${p.bonus_value}%` :
                       p.bonus_type === 'free_spins'    ? `${p.bonus_value} Spins` :
                       p.bonus_type === 'cashback'      ? `${p.bonus_value}%` :
                       `${p.bonus_value}%`}
                    </strong>
                  </div>
                )}
                {p.wagering_req && (
                  <div className="detail-chip"><span>Wagering</span><strong>{p.wagering_req}x</strong></div>
                )}
                {p.min_deposit > 0 && (
                  <div className="detail-chip"><span>Min Deposit</span><strong>${p.min_deposit}</strong></div>
                )}
                {p.max_bonus && (
                  <div className="detail-chip"><span>Max Bonus</span><strong>${p.max_bonus}</strong></div>
                )}
              </div>

              {p.code ? (
                <div className="promo-code-row">
                  <div className="promo-code-display">
                    <span>{p.code}</span>
                    <button className="copy-btn" onClick={() => copyCode(p.code)}>
                      {copied === p.code ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <button className="claim-btn" style={{ borderColor: p.badge_color + '66', color: p.badge_color }}
                    onClick={() => { setCode(p.code); claimCode(p.code); }} disabled={loading}>
                    Claim Bonus
                  </button>
                </div>
              ) : (
                <button className="claim-btn auto" style={{ background: p.badge_color + '22', color: p.badge_color, borderColor: p.badge_color + '44' }}>
                  ✅ Auto Applied
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Terms */}
      <div className="promo-terms">
        <p>⚠️ All bonuses are subject to wagering requirements. Bonuses must be wagered the required number of times before withdrawal. 18+ only. Play responsibly.</p>
      </div>
    </div>
  );
}
