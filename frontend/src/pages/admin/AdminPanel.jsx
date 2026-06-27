import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Check, X, Clock, Users, TrendingUp, DollarSign, AlertCircle } from 'lucide-react';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import './AdminPanel.css';

const STATUS_COLORS = {
  pending:    '#f5c518',
  approved:   '#3b82f6',
  rejected:   '#ef4444',
  processing: '#8b5cf6',
  completed:  '#00e701',
};

const METHOD_LABELS = {
  'crypto-btc':   '₿ Bitcoin',
  'crypto-btc-w': '₿ Bitcoin',
  'crypto-eth':   'Ξ Ethereum',
  'crypto-eth-w': 'Ξ Ethereum',
  'crypto-usdt':  '₮ USDT',
  'crypto-usdt-w':'₮ USDT',
  'paypal':       '🅿️ PayPal',
  'paypal-w':     '🅿️ PayPal',
  'bank':         '🏦 Bank',
  'bank-w':       '🏦 Bank',
  'card-w':       '💳 Card',
  'skrill':       '💜 Skrill',
  'skrill-w':     '💜 Skrill',
};

function WithdrawalRow({ wr, onApprove, onReject }) {
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState('');
  const [acting, setActing] = useState(false);

  let destParsed = {};
  try { destParsed = JSON.parse(wr.destination); } catch {}

  const approve = async () => {
    setActing(true);
    try { await onApprove(wr.id, note); }
    finally { setActing(false); }
  };

  const reject = async () => {
    if (!note) { toast.error('Please add a rejection reason'); return; }
    setActing(true);
    try { await onReject(wr.id, note); }
    finally { setActing(false); }
  };

  return (
    <div className="wr-row">
      <div className="wr-main" onClick={() => setExpanded(v => !v)}>
        <div className="wr-user">
          <strong>{wr.username}</strong>
          <span>{wr.email}</span>
        </div>
        <div className="wr-amount">${parseFloat(wr.amount).toFixed(2)}</div>
        <div className="wr-method">{METHOD_LABELS[wr.method] || wr.method}</div>
        <div className="wr-date">{new Date(wr.created_at).toLocaleString()}</div>
        <div className="wr-user-bal">Bal: ${parseFloat(wr.user_balance || 0).toFixed(2)}</div>
        <span className="wr-status" style={{ color: STATUS_COLORS[wr.status] }}>
          {wr.status.toUpperCase()}
        </span>
        <span className="wr-expand">{expanded ? '▲' : '▼'}</span>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div className="wr-details"
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}>

            {/* Destination details */}
            <div className="wr-dest">
              <h4>Destination Details</h4>
              {Object.entries(destParsed).filter(([k]) => k !== 'method').map(([k, v]) => (
                <div key={k} className="wr-dest-row">
                  <span>{k.replace(/([A-Z])/g, ' $1').trim()}</span>
                  <code>{String(v)}</code>
                </div>
              ))}
            </div>

            {/* Admin note */}
            <div className="wr-note-wrap">
              <label>Admin Note {wr.status === 'pending' && <span className="required">(required for rejection)</span>}</label>
              <textarea
                placeholder="Add a note (e.g. 'Approved — processing via Coinbase' or 'Rejected — KYC not verified')"
                value={note} onChange={e => setNote(e.target.value)}
                rows={2} disabled={wr.status !== 'pending'}
              />
            </div>

            {/* Action buttons — only for pending */}
            {wr.status === 'pending' && (
              <div className="wr-actions">
                <button className="wr-btn approve" onClick={approve} disabled={acting}>
                  {acting ? '...' : <><Check size={14}/> Approve & Process</>}
                </button>
                <button className="wr-btn reject" onClick={reject} disabled={acting}>
                  {acting ? '...' : <><X size={14}/> Reject & Refund</>}
                </button>
              </div>
            )}

            {wr.admin_note && (
              <div className="wr-admin-note">💬 Admin: {wr.admin_note}</div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('withdrawals');
  const [withdrawals, setWithdrawals] = useState([]);
  const [filterStatus, setFilterStatus] = useState('pending');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Redirect non-admins
  useEffect(() => {
    if (user && user.role !== 'admin') {
      toast.error('Admin access required');
      navigate('/');
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [filterStatus]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [wRes] = await Promise.all([
        api.get(`/payments/admin/withdrawals?status=${filterStatus}`),
      ]);
      setWithdrawals(wRes.data.requests);

      // Basic stats from users
      const sRes = await api.get('/leaderboard?period=alltime').catch(() => null);
      if (sRes) {
        const lb = sRes.data.leaderboard;
        setStats({
          totalUsers: lb.length,
          totalWagered: lb.reduce((s, u) => s + parseFloat(u.total_wagered || 0), 0),
          totalWon: lb.reduce((s, u) => s + parseFloat(u.total_won || 0), 0),
        });
      }
    } catch (err) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const approve = async (id, note) => {
    try {
      await api.post(`/payments/admin/withdrawals/${id}/approve`, { admin_note: note });
      toast.success(`Withdrawal #${id} approved`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const reject = async (id, note) => {
    try {
      await api.post(`/payments/admin/withdrawals/${id}/reject`, { admin_note: note });
      toast.success(`Withdrawal #${id} rejected — funds returned to user`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  if (!user || user.role !== 'admin') return null;

  const pendingCount = withdrawals.filter(w => w.status === 'pending').length;

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div className="admin-title">
          <Shield size={22}/>
          <h1>Admin Panel</h1>
          <span className="admin-badge">👑 {user.username}</span>
        </div>
      </div>

      {/* Stats cards */}
      {stats && (
        <div className="admin-stats">
          <div className="as-card">
            <Users size={20} className="as-icon" style={{ color: '#3b82f6' }}/>
            <div><p className="as-val">{stats.totalUsers}</p><p className="as-lbl">Total Players</p></div>
          </div>
          <div className="as-card">
            <TrendingUp size={20} className="as-icon" style={{ color: '#f5c518' }}/>
            <div><p className="as-val">${stats.totalWagered.toFixed(0)}</p><p className="as-lbl">Total Wagered</p></div>
          </div>
          <div className="as-card">
            <DollarSign size={20} className="as-icon" style={{ color: '#00e701' }}/>
            <div><p className="as-val">${stats.totalWon.toFixed(0)}</p><p className="as-lbl">Total Won</p></div>
          </div>
          <div className="as-card">
            <AlertCircle size={20} className="as-icon" style={{ color: '#f5c518' }}/>
            <div><p className="as-val">{pendingCount}</p><p className="as-lbl">Pending Withdrawals</p></div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="admin-tabs">
        {['withdrawals'].map(t => (
          <button key={t} className={`admin-tab ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
            {t === 'withdrawals' && pendingCount > 0 && (
              <span className="tab-badge">{pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      {tab === 'withdrawals' && (
        <div className="admin-section">
          {/* Filter */}
          <div className="wr-filter">
            <span>Filter:</span>
            {['pending', 'approved', 'rejected', 'completed'].map(s => (
              <button key={s} className={`wrf-btn ${filterStatus === s ? 'active' : ''}`}
                style={filterStatus === s ? { borderColor: STATUS_COLORS[s], color: STATUS_COLORS[s] } : {}}
                onClick={() => setFilterStatus(s)}>
                {s.toUpperCase()}
              </button>
            ))}
            <button className="wrf-refresh" onClick={loadData}>↻ Refresh</button>
          </div>

          {/* Table header */}
          <div className="wr-table-header">
            <span>Player</span>
            <span>Amount</span>
            <span>Method</span>
            <span>Requested</span>
            <span>Their Balance</span>
            <span>Status</span>
            <span></span>
          </div>

          {loading && <div className="admin-loading">Loading...</div>}

          {!loading && withdrawals.length === 0 && (
            <div className="admin-empty">
              <Clock size={32}/>
              <p>No {filterStatus} withdrawals</p>
            </div>
          )}

          <div className="wr-list">
            {withdrawals.map(wr => (
              <WithdrawalRow key={wr.id} wr={wr} onApprove={approve} onReject={reject}/>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
