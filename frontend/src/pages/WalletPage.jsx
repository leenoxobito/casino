import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, ArrowDownLeft, ArrowUpRight, Clock, ChevronRight, X, Check, Copy, Shield } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import StripeCheckout from '../components/payment/StripeCheckout';
import CryptoCheckout from '../components/payment/CryptoCheckout';
import toast from 'react-hot-toast';
import './WalletPage.css';

const TX_ICONS  = { deposit:'⬇️', withdrawal:'⬆️', bet:'🎰', win:'🏆', bonus:'🎁', referral:'👥' };
const TX_COLORS = { deposit:'#22c55e', withdrawal:'#ef4444', bet:'#f5c518', win:'#00e701', bonus:'#8b5cf6', referral:'#06b6d4' };

const DEPOSIT_METHODS = [
  { id:'stripe',       label:'Credit / Debit Card', icon:'💳', tag:'Instant',   color:'#1a56db', type:'stripe' },
  { id:'crypto-btc',   label:'Bitcoin (BTC)',        icon:'₿',  tag:'10–30 min', color:'#f7931a', type:'crypto', currency:'BTC' },
  { id:'crypto-eth',   label:'Ethereum (ETH)',       icon:'Ξ',  tag:'5–15 min',  color:'#627eea', type:'crypto', currency:'ETH' },
  { id:'crypto-usdt',  label:'USDT (TRC-20)',        icon:'₮',  tag:'Instant',   color:'#26a17b', type:'crypto', currency:'USDT' },
  { id:'crypto-ltc',   label:'Litecoin (LTC)',       icon:'Ł',  tag:'15–30 min', color:'#345d9d', type:'crypto', currency:'LTC' },
  { id:'paypal',       label:'PayPal',               icon:'🅿️', tag:'Instant',   color:'#003087', type:'email' },
  { id:'bank',         label:'Bank Transfer',        icon:'🏦', tag:'1–3 days',  color:'#64748b', type:'bank' },
  { id:'skrill',       label:'Skrill',               icon:'💜', tag:'Instant',   color:'#862165', type:'email' },
];

const WITHDRAW_METHODS = [
  { id:'crypto-btc-w',  label:'Bitcoin (BTC)',      icon:'₿',  tag:'10–30 min', color:'#f7931a', type:'crypto-w', currency:'BTC' },
  { id:'crypto-eth-w',  label:'Ethereum (ETH)',     icon:'Ξ',  tag:'5–15 min',  color:'#627eea', type:'crypto-w', currency:'ETH' },
  { id:'crypto-usdt-w', label:'USDT (TRC-20)',      icon:'₮',  tag:'Instant',   color:'#26a17b', type:'crypto-w', currency:'USDT' },
  { id:'card-w',        label:'Visa / Mastercard',  icon:'💳', tag:'1–3 days',  color:'#1a56db', type:'card-w' },
  { id:'paypal-w',      label:'PayPal',             icon:'🅿️', tag:'Instant',   color:'#003087', type:'email-w' },
  { id:'bank-w',        label:'Bank Transfer',      icon:'🏦', tag:'1–5 days',  color:'#64748b', type:'bank-w' },
];

function WithdrawForm({ method, amount, onSuccess, onCancel }) {
  const [fields, setFields] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (k,v) => setFields(f=>({...f,[k]:v}));

  const submit = async () => {
    setLoading(true);
    try {
      const destination = JSON.stringify({ method: method.id, ...fields });
      const res = await api.post('/payments/withdraw/request', {
        amount: parseFloat(amount), method: method.id, destination,
      });
      toast.success(res.data.message);
      onSuccess(res.data);
    } catch(err) {
      toast.error(err.response?.data?.message || 'Failed to submit');
    } finally { setLoading(false); }
  };

  const isValid = () => {
    if (method.type === 'crypto-w') return fields.address?.length > 10;
    if (method.type === 'email-w')  return fields.email?.includes('@');
    if (method.type === 'card-w')   return fields.cardNumber?.length > 10 && fields.name;
    if (method.type === 'bank-w')   return fields.accountNumber && fields.sortCode && fields.accountName;
    return false;
  };

  return (
    <div className="wf-form">
      <div className="pf-amount-display">
        <span>Withdrawing</span>
        <strong>${parseFloat(amount).toFixed(2)}</strong>
      </div>

      {method.type === 'crypto-w' && (
        <>
          <div className="pf-field">
            <label>Your {method.currency} Wallet Address</label>
            <input placeholder={`Enter your ${method.currency} address`}
              value={fields.address||''} onChange={e=>set('address',e.target.value)}/>
          </div>
          <div className="wf-warning">⚠️ Double-check address — crypto withdrawals are irreversible</div>
        </>
      )}

      {method.type === 'email-w' && (
        <div className="pf-field">
          <label>{method.label} Email</label>
          <input type="email" placeholder="your@email.com"
            value={fields.email||''} onChange={e=>set('email',e.target.value)}/>
        </div>
      )}

      {method.type === 'card-w' && (
        <>
          <div className="pf-field"><label>Cardholder Name</label>
            <input placeholder="JOHN DOE" value={fields.name||''} onChange={e=>set('name',e.target.value.toUpperCase())}/>
          </div>
          <div className="pf-field"><label>Card Number (last 4 digits for verification)</label>
            <input placeholder="**** **** **** 1234" value={fields.cardNumber||''} onChange={e=>set('cardNumber',e.target.value)}/>
          </div>
        </>
      )}

      {method.type === 'bank-w' && (
        <>
          <div className="pf-field"><label>Account Holder Name</label>
            <input placeholder="John Doe" value={fields.accountName||''} onChange={e=>set('accountName',e.target.value)}/>
          </div>
          <div className="pf-field"><label>Account Number / IBAN</label>
            <input placeholder="GB29 NWBK 6016 1331 9268 19" value={fields.accountNumber||''} onChange={e=>set('accountNumber',e.target.value)}/>
          </div>
          <div className="pf-row">
            <div className="pf-field"><label>Sort Code / Routing</label>
              <input placeholder="60-16-13" value={fields.sortCode||''} onChange={e=>set('sortCode',e.target.value)}/>
            </div>
            <div className="pf-field"><label>Bank Name</label>
              <input placeholder="Barclays" value={fields.bankName||''} onChange={e=>set('bankName',e.target.value)}/>
            </div>
          </div>
        </>
      )}

      <div className="pf-security"><Shield size={12}/> Processed within 24 hours · Admin reviewed</div>

      <div className="sf-actions">
        <button className="sf-cancel" onClick={onCancel}>Cancel</button>
        <button className="sf-pay" onClick={submit} disabled={loading || !isValid()}>
          {loading ? <span className="sf-spinner"/> : `Request Withdrawal`}
        </button>
      </div>
    </div>
  );
}

export default function WalletPage() {
  const { user, updateBalance } = useAuth();
  const [tab, setTab]             = useState('overview');
  const [stats, setStats]         = useState(null);
  const [txs, setTxs]             = useState(null);
  const [pendingWr, setPendingWr] = useState([]);
  const [step, setStep]           = useState('method');
  const [method, setMethod]       = useState(null);
  const [amount, setAmount]       = useState('');
  const [successData, setSuccessData] = useState(null);

  useEffect(() => {
    api.get('/wallet/stats').then(r=>setStats(r.data)).catch(()=>{});
    api.get('/wallet/transactions').then(r=>setTxs(r.data.transactions)).catch(()=>{});
    api.get('/payments/withdraw/my-requests').then(r=>setPendingWr(r.data.requests)).catch(()=>{});
  }, []);

  const resetFlow = () => { setStep('method'); setMethod(null); setAmount(''); setSuccessData(null); };

  const onDepositSuccess = async (data) => {
    const r = await api.get('/wallet/stats').catch(()=>null);
    if(r) setStats(r.data);
    const t = await api.get('/wallet/transactions').catch(()=>null);
    if(t) setTxs(t.data.transactions);
    setSuccessData({ type:'deposit', amount: parseFloat(amount) });
    setStep('success');
    // refresh balance
    const u = await api.get('/auth/me').catch(()=>null);
    if(u) updateBalance(u.data.user.balance);
  };

  const onWithdrawSuccess = async (data) => {
    setSuccessData({ type:'withdraw', amount: parseFloat(amount), newBalance: data.newBalance });
    updateBalance(data.newBalance);
    setStep('success');
    const t = await api.get('/wallet/transactions').catch(()=>null);
    if(t) setTxs(t.data.transactions);
    const w = await api.get('/payments/withdraw/my-requests').catch(()=>null);
    if(w) setPendingWr(w.data.requests);
  };

  const methods = tab==='deposit' ? DEPOSIT_METHODS : WITHDRAW_METHODS;

  if (!user) return <div className="wallet-guest"><p>🔒 Log in to view your wallet</p></div>;

  return (
    <div className="wallet-page">
      <h1><Wallet size={22}/> Wallet</h1>

      <motion.div className="balance-card" initial={{y:20,opacity:0}} animate={{y:0,opacity:1}}>
        <div className="balance-label">Total Balance</div>
        <div className="balance-big">${parseFloat(user.balance).toFixed(2)}</div>
        <div className="balance-actions">
          <button className={`ba-btn deposit ${tab==='deposit'?'active':''}`}
            onClick={()=>{setTab('deposit');resetFlow();}}>
            <ArrowDownLeft size={16}/> Deposit
          </button>
          <button className={`ba-btn withdraw ${tab==='withdraw'?'active':''}`}
            onClick={()=>{setTab('withdraw');resetFlow();}}>
            <ArrowUpRight size={16}/> Withdraw
          </button>
        </div>
      </motion.div>

      {stats && (
        <div className="wallet-stats">
          {[
            {label:'Total Wagered', value:`$${parseFloat(stats.total_wagered||0).toFixed(2)}`, color:'#f5c518'},
            {label:'Total Won',     value:`$${parseFloat(stats.total_won||0).toFixed(2)}`,     color:'#00e701'},
            {label:'Net P&L',       value:`$${parseFloat(stats.net_profit||0).toFixed(2)}`,    color:parseFloat(stats.net_profit)>=0?'#00e701':'#ef4444'},
            {label:'Total Bets',    value:stats.total_bets||0,                                  color:'#8b5cf6'},
          ].map(s=>(
            <div key={s.label} className="wallet-stat">
              <p className="ws-value" style={{color:s.color}}>{s.value}</p>
              <p className="ws-label">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="wallet-tabs">
        {['overview','deposit','withdraw'].map(t=>(
          <button key={t} className={`wtab ${tab===t?'active':''}`}
            onClick={()=>{setTab(t);resetFlow();}}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>

      {tab==='overview' && (
        <>
          {pendingWr.filter(w=>w.status==='pending').length>0 && (
            <div className="pending-wr-banner">
              ⏳ You have {pendingWr.filter(w=>w.status==='pending').length} pending withdrawal request(s) — under review
            </div>
          )}
          <div className="tx-list">
            <h3><Clock size={16}/> Transaction History</h3>
            {!txs && <p className="tx-empty">Loading...</p>}
            {txs?.length===0 && <p className="tx-empty">No transactions yet</p>}
            {txs?.map(tx=>(
              <motion.div key={tx.id} className="tx-row" initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}}>
                <div className="tx-icon">{TX_ICONS[tx.type]||'💸'}</div>
                <div className="tx-info">
                  <p className="tx-type" style={{color:TX_COLORS[tx.type]}}>{tx.type.toUpperCase()}</p>
                  <p className="tx-notes">{tx.notes||tx.ref}</p>
                </div>
                <div className="tx-right">
                  <p className="tx-amount" style={{color:['deposit','win','bonus','referral'].includes(tx.type)?'#00e701':'#ef4444'}}>
                    {['deposit','win','bonus','referral'].includes(tx.type)?'+':'-'}${parseFloat(tx.amount).toFixed(2)}
                  </p>
                  <p className={`tx-status ${tx.status}`}>{tx.status}</p>
                  <p className="tx-date">{new Date(tx.created_at).toLocaleDateString()}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      {(tab==='deposit'||tab==='withdraw') && (
        <div className="payment-flow">
          <div className="pf-breadcrumb">
            {['method','amount','pay'].map((s,i)=>(
              <React.Fragment key={s}>
                <span className={`pf-crumb ${step===s?'active':['amount','pay','success'].indexOf(step)>i?'done':''}`}>
                  {['amount','pay','success'].indexOf(step)>i?<Check size={12}/>:i+1} {s==='pay'?tab==='deposit'?'Pay':'Details':s.charAt(0).toUpperCase()+s.slice(1)}
                </span>
                {i<2&&<ChevronRight size={12} className="pf-crumb-sep"/>}
              </React.Fragment>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {step==='method' && (
              <motion.div key="method" className="pf-step" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}}>
                <h3>{tab==='deposit'?'Select Deposit Method':'Select Withdrawal Method'}</h3>
                <div className="pm-grid">
                  {methods.map(m=>(
                    <button key={m.id} className="pm-card" onClick={()=>{setMethod(m);setStep('amount');}}>
                      <div className="pm-icon" style={{background:m.color+'22',color:m.color}}>{m.icon}</div>
                      <div className="pm-info">
                        <span className="pm-label">{m.label}</span>
                        <span className="pm-tag">{m.tag}</span>
                      </div>
                      <ChevronRight size={14} className="pm-arrow"/>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step==='amount' && method && (
              <motion.div key="amount" className="pf-step" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}}>
                <div className="pf-step-header">
                  <button className="pf-back" onClick={()=>setStep('method')}><X size={16}/></button>
                  <div className="pf-method-badge" style={{color:method.color}}>{method.icon} {method.label}</div>
                </div>
                <h3>Enter Amount</h3>
                <div className="pf-amount-input-wrap">
                  <span className="pf-currency">$</span>
                  <input type="number" className="pf-big-input" placeholder="0.00"
                    value={amount} onChange={e=>setAmount(e.target.value)}
                    min={tab==='deposit'?10:20}/>
                </div>
                <div className="pf-quick-amounts">
                  {(tab==='deposit'?[20,50,100,200,500,1000]:[20,50,100,200,500]).map(a=>(
                    <button key={a} className={`pqa-btn ${parseFloat(amount)===a?'active':''}`}
                      onClick={()=>setAmount(String(a))}>
                      ${a}
                    </button>
                  ))}
                </div>
                <div className="pf-limits">
                  Min: ${tab==='deposit'?10:20} · Max: ${tab==='deposit'?'10,000':'5,000'}
                  {tab==='withdraw'&&<span> · Balance: <strong style={{color:'var(--accent-gold)'}}>${parseFloat(user.balance).toFixed(2)}</strong></span>}
                </div>
                <button className="pf-next-btn" onClick={()=>{
                  const a=parseFloat(amount);
                  if(!a||a<(tab==='deposit'?10:20)){toast.error(`Minimum ${tab==='deposit'?'$10':'$20'}`);return;}
                  if(tab==='withdraw'&&a>parseFloat(user.balance)){toast.error('Insufficient balance');return;}
                  setStep('pay');
                }}>
                  Continue <ChevronRight size={16}/>
                </button>
              </motion.div>
            )}

            {step==='pay' && method && (
              <motion.div key="pay" className="pf-step" initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}}>
                <div className="pf-step-header">
                  <button className="pf-back" onClick={()=>setStep('amount')}><X size={16}/></button>
                  <div className="pf-method-badge" style={{color:method.color}}>
                    {method.icon} {method.label} · ${parseFloat(amount).toFixed(2)}
                  </div>
                </div>
                {method.type==='stripe' && (
                  <StripeCheckout amount={parseFloat(amount)} onSuccess={onDepositSuccess} onCancel={()=>setStep('amount')}/>
                )}
                {method.type==='crypto' && (
                  <CryptoCheckout amount={parseFloat(amount)} currency={method.currency} onSuccess={onDepositSuccess} onCancel={()=>setStep('amount')}/>
                )}
                {['email','bank','crypto-w','card-w','email-w','bank-w'].includes(method.type) && (
                  <WithdrawForm method={method} amount={amount} onSuccess={onWithdrawSuccess} onCancel={()=>setStep('amount')}/>
                )}
              </motion.div>
            )}

            {step==='success' && successData && (
              <motion.div key="success" className="pf-step success-step"
                initial={{scale:.8,opacity:0}} animate={{scale:1,opacity:1}}>
                <div className="ss-icon">{successData.type==='deposit'?'✅':'⏳'}</div>
                <h2>{successData.type==='deposit'?'Deposit Successful!':'Withdrawal Requested!'}</h2>
                <div className="ss-amount">${parseFloat(successData.amount).toFixed(2)}</div>
                <p className="ss-sub">
                  {successData.type==='deposit'
                    ? 'Funds will be credited once payment is confirmed'
                    : 'Your withdrawal is being reviewed (within 24 hours)'}
                </p>
                {successData.newBalance && (
                  <div className="ss-balance">New Balance: <strong>${parseFloat(successData.newBalance).toFixed(2)}</strong></div>
                )}
                <div className="ss-actions">
                  <button className="ss-btn primary" onClick={resetFlow}>Make Another</button>
                  <button className="ss-btn secondary" onClick={()=>{resetFlow();setTab('overview');}}>View History</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
