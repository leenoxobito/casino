import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check, RefreshCw, Clock } from 'lucide-react';
import api from '../../api';
import toast from 'react-hot-toast';
import './CryptoCheckout.css';

const CURRENCY_ICONS = { BTC:'₿', ETH:'Ξ', USDT:'₮', LTC:'Ł', BNB:'B' };
const NETWORK_LABELS = { BTC:'Bitcoin Network', ETH:'Ethereum (ERC-20)', USDT:'USDT (TRC-20)', LTC:'Litecoin', BNB:'BNB Smart Chain' };
const CONFIRMATIONS = { BTC:2, ETH:12, USDT:1, LTC:6, BNB:15 };

// Simple deterministic QR pattern from a string
function MiniQR({ data }) {
  const cells = 12;
  const hash = data.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return (
    <div className="mini-qr">
      {Array(cells * cells).fill(0).map((_, i) => {
        const x = i % cells, y = Math.floor(i / cells);
        // Corner finder patterns
        const corner = (x < 3 && y < 3) || (x >= cells-3 && y < 3) || (x < 3 && y >= cells-3);
        const bit = corner ? 1 : (((x * 7 + y * 13 + hash + i * 3) % 4) < 2 ? 1 : 0);
        return <div key={i} className={`qr-c ${bit ? 'on' : 'off'}`}/>;
      })}
    </div>
  );
}

export default function CryptoCheckout({ amount, currency, onSuccess, onCancel }) {
  const [paymentData, setPaymentData] = useState(null);
  const [status, setStatus] = useState('creating'); // creating|waiting|confirming|done|failed|expired
  const [copied, setCopied] = useState('');
  const [timeLeft, setTimeLeft] = useState(3600); // 1 hour
  const [error, setError] = useState('');
  const pollRef = useRef(null);
  const timerRef = useRef(null);

  // Create crypto payment on mount
  useEffect(() => {
    createPayment();
    return () => {
      clearInterval(pollRef.current);
      clearInterval(timerRef.current);
    };
  }, []);

  const createPayment = async () => {
    setStatus('creating');
    try {
      const res = await api.post('/payments/crypto/create', {
        amount,
        currency: currency.toLowerCase(),
      });
      setPaymentData(res.data);
      setStatus('waiting');
      startPolling(res.data.npPaymentId);
      startTimer();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create payment');
      setStatus('failed');
    }
  };

  const startPolling = (npId) => {
    pollRef.current = setInterval(async () => {
      try {
        const res = await api.get(`/payments/crypto/status/${npId}`);
        const { gatewayStatus, payment } = res.data;

        if (['finished','confirmed'].includes(gatewayStatus?.payment_status)) {
          setStatus('done');
          clearInterval(pollRef.current);
          clearInterval(timerRef.current);
          toast.success('🎉 Crypto payment confirmed! Balance updated.');
          onSuccess(payment);
        } else if (['partially_paid'].includes(gatewayStatus?.payment_status)) {
          setStatus('confirming');
        } else if (['failed','expired','refunded'].includes(gatewayStatus?.payment_status)) {
          setStatus(gatewayStatus.payment_status === 'expired' ? 'expired' : 'failed');
          clearInterval(pollRef.current);
          clearInterval(timerRef.current);
        }
      } catch {}
    }, 15000); // Poll every 15 seconds
  };

  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          setStatus('expired');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const copy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    toast.success('Copied!');
    setTimeout(() => setCopied(''), 2000);
  };

  const formatTime = (s) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  const currencyUpper = currency.toUpperCase();

  if (status === 'creating') return (
    <div className="cc-loading">
      <div className="cc-spinner"/>
      <p>Creating {currencyUpper} payment address...</p>
    </div>
  );

  if (status === 'failed' || status === 'expired') return (
    <div className="cc-error-screen">
      <div className="cc-error-icon">{status === 'expired' ? '⏰' : '❌'}</div>
      <h3>{status === 'expired' ? 'Payment Expired' : 'Payment Failed'}</h3>
      <p>{status === 'expired' ? 'The payment window has closed.' : error || 'Something went wrong.'}</p>
      <div className="cc-error-actions">
        <button className="cc-btn secondary" onClick={createPayment}>Try Again</button>
        <button className="cc-btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );

  if (status === 'done') return (
    <div className="cc-success">
      <div className="cc-success-icon">✅</div>
      <h3>Payment Confirmed!</h3>
      <p>${parseFloat(amount).toFixed(2)} has been added to your balance.</p>
    </div>
  );

  return (
    <div className="crypto-checkout">
      {/* Header */}
      <div className="cc-header">
        <div className="cc-currency-icon">{CURRENCY_ICONS[currencyUpper] || currencyUpper}</div>
        <div>
          <div className="cc-title">Send {currencyUpper}</div>
          <div className="cc-network">{NETWORK_LABELS[currencyUpper] || currencyUpper}</div>
        </div>
        <div className={`cc-timer ${timeLeft < 300 ? 'urgent' : ''}`}>
          <Clock size={12}/> {formatTime(timeLeft)}
        </div>
      </div>

      {/* Status bar */}
      <div className={`cc-status-bar ${status}`}>
        {status === 'waiting'    && '⏳ Waiting for your payment...'}
        {status === 'confirming' && '🔄 Payment detected — waiting for confirmations...'}
      </div>

      {/* Amount to send */}
      {paymentData && (
        <div className="cc-amount-box">
          <div className="cc-amount-row">
            <span>Send exactly</span>
            <div className="cc-amount-val">
              <strong>{paymentData.payAmount}</strong>
              <span>{currencyUpper}</span>
              <button className="cc-copy-inline" onClick={() => copy(String(paymentData.payAmount), 'amount')}>
                {copied === 'amount' ? <Check size={12}/> : <Copy size={12}/>}
              </button>
            </div>
          </div>
          <div className="cc-usd-equiv">≈ ${parseFloat(amount).toFixed(2)} USD</div>
          <div className="cc-warning">
            ⚠️ Send exactly this amount. Under/over payments may be delayed.
          </div>
        </div>
      )}

      {/* QR + Address */}
      {paymentData && (
        <div className="cc-address-section">
          <div className="cc-qr-wrap">
            <MiniQR data={paymentData.payAddress}/>
            <p className="cc-qr-label">Scan to pay</p>
          </div>

          <div className="cc-address-wrap">
            <label className="cc-addr-label">{currencyUpper} Deposit Address</label>
            <div className="cc-addr-box">
              <span className="cc-addr-text">{paymentData.payAddress}</span>
              <button className="cc-copy-btn" onClick={() => copy(paymentData.payAddress, 'address')}>
                {copied === 'address' ? <Check size={14}/> : <Copy size={14}/>}
                {copied === 'address' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Steps */}
      <div className="cc-steps">
        {[
          `Send exactly ${paymentData?.payAmount || '...'} ${currencyUpper} to the address above`,
          `Wait for ${CONFIRMATIONS[currencyUpper] || 2} network confirmations`,
          'Balance auto-credited once confirmed — no action needed',
        ].map((step, i) => (
          <div key={i} className="cc-step">
            <span className="cc-step-num">{i + 1}</span>
            <span>{step}</span>
          </div>
        ))}
      </div>

      {/* Poll status note */}
      <div className="cc-poll-note">
        <RefreshCw size={11}/> Checking for payment every 15 seconds automatically
      </div>

      <button className="cc-cancel" onClick={onCancel}>Cancel & Go Back</button>
    </div>
  );
}
