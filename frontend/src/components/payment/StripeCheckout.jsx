import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Shield, Lock } from 'lucide-react';
import api from '../../api';
import toast from 'react-hot-toast';
import './StripeCheckout.css';

// Inner form — uses Stripe hooks, must be inside <Elements>
function CheckoutForm({ amount, onSuccess, onCancel }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    setError('');

    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required', // don't redirect for card payments
        confirmParams: {
          return_url: `${window.location.origin}/wallet?deposit=success`,
        },
      });

      if (stripeError) {
        setError(stripeError.message);
        toast.error(stripeError.message);
      } else if (paymentIntent?.status === 'succeeded') {
        toast.success(`✅ Payment confirmed! $${amount} will be credited shortly.`);
        onSuccess(paymentIntent);
      } else {
        // Payment requires additional action (3D Secure etc) — Stripe handles it
        toast('Processing payment...');
      }
    } catch (err) {
      setError(err.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="stripe-form">
      <div className="sf-amount-display">
        <span>Depositing</span>
        <strong>${parseFloat(amount).toFixed(2)}</strong>
      </div>

      {/* Stripe's own secure card input */}
      <div className="sf-element-wrap">
        <PaymentElement options={{
          layout: 'tabs',
          wallets: { applePay: 'auto', googlePay: 'auto' },
        }}/>
      </div>

      {error && <div className="sf-error">⚠️ {error}</div>}

      <div className="sf-security">
        <Shield size={12}/> Payments secured by Stripe · 256-bit SSL · PCI DSS Level 1
      </div>

      <div className="sf-actions">
        <button type="button" className="sf-cancel" onClick={onCancel} disabled={loading}>
          Cancel
        </button>
        <button type="submit" className="sf-pay" disabled={loading || !stripe}>
          {loading
            ? <><span className="sf-spinner"/> Processing...</>
            : <><Lock size={14}/> Pay ${parseFloat(amount).toFixed(2)}</>
          }
        </button>
      </div>

      <div className="sf-test-cards">
        <p>🧪 Test cards:</p>
        <code>4242 4242 4242 4242</code> — Success<br/>
        <code>4000 0025 0000 3155</code> — 3D Secure<br/>
        <code>4000 0000 0000 9995</code> — Decline<br/>
        <span>Any future date · Any CVV</span>
      </div>
    </form>
  );
}

// Outer component — loads Stripe, creates PaymentIntent, renders Elements
export default function StripeCheckout({ amount, onSuccess, onCancel }) {
  const [stripePromise, setStripePromise] = useState(null);
  const [clientSecret, setClientSecret] = useState('');
  const [loadingIntent, setLoadingIntent] = useState(true);
  const [intentError, setIntentError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        // Get client secret + publishable key from our backend
        const res = await api.post('/payments/stripe/create-intent', { amount });
        if (cancelled) return;

        const { clientSecret: cs, publishableKey } = res.data;
        setClientSecret(cs);
        setStripePromise(loadStripe(publishableKey));
      } catch (err) {
        if (!cancelled) setIntentError(err.response?.data?.message || 'Failed to initialise payment');
      } finally {
        if (!cancelled) setLoadingIntent(false);
      }
    };

    init();
    return () => { cancelled = true; };
  }, [amount]);

  if (loadingIntent) return (
    <div className="sf-loading">
      <span className="sf-spinner large"/>
      <p>Initialising secure payment...</p>
    </div>
  );

  if (intentError) return (
    <div className="sf-error-screen">
      <p>⚠️ {intentError}</p>
      <button onClick={onCancel}>Go Back</button>
    </div>
  );

  const appearance = {
    theme: 'night',
    variables: {
      colorPrimary: '#f5c518',
      colorBackground: '#111827',
      colorText: '#f1f5f9',
      colorDanger: '#ef4444',
      fontFamily: 'Inter, sans-serif',
      borderRadius: '8px',
    },
  };

  return (
    <Elements stripe={stripePromise} options={{ clientSecret, appearance }}>
      <CheckoutForm amount={amount} onSuccess={onSuccess} onCancel={onCancel}/>
    </Elements>
  );
}
