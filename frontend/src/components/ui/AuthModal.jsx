import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Eye, EyeOff, Loader } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import './AuthModal.css';

export default function AuthModal({ mode, onClose, onSwitchMode }) {
  const { login, register } = useAuth();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        toast.success('Welcome back! 🎰');
      } else {
        await register(form.username, form.email, form.password);
        toast.success('Account created! $1000 bonus added 🎉');
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
        <motion.div className="modal-box" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()}>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>

          <div className="modal-header">
            <div className="modal-logo">🎰</div>
            <h2>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
            <p>{mode === 'login' ? 'Sign in to continue playing' : 'Get $1,000 welcome bonus'}</p>
          </div>

          <div className="modal-tabs">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => onSwitchMode('login')}>Log In</button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => onSwitchMode('register')}>Register</button>
          </div>

          <form onSubmit={submit} className="modal-form">
            {mode === 'register' && (
              <div className="form-group">
                <label>Username</label>
                <input name="username" placeholder="Choose a username" value={form.username} onChange={handle} required />
              </div>
            )}
            <div className="form-group">
              <label>Email</label>
              <input name="email" type="email" placeholder="your@email.com" value={form.email} onChange={handle} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <div className="pw-wrap">
                <input name="password" type={showPw ? 'text' : 'password'} placeholder="••••••••" value={form.password} onChange={handle} required />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(v => !v)}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div className="bonus-banner">
                🎁 <strong>$1,000 Welcome Bonus</strong> automatically added on sign up!
              </div>
            )}

            <button type="submit" className="modal-submit" disabled={loading}>
              {loading ? <Loader size={18} className="spin" /> : mode === 'login' ? 'Log In' : 'Create Account'}
            </button>
          </form>

          <p className="modal-footer-text">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button className="link-btn" onClick={() => onSwitchMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Register' : 'Log In'}
            </button>
          </p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
