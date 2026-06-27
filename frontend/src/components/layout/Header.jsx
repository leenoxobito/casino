import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wallet, LogOut, User, ChevronDown, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthModal from '../ui/AuthModal';
import './Header.css';

export default function Header({ onMenuToggle }) {
  const { user, logout } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [showDropdown, setShowDropdown] = useState(false);

  const openLogin = () => { setAuthMode('login'); setShowAuth(true); };
  const openRegister = () => { setAuthMode('register'); setShowAuth(true); };

  return (
    <>
      <header className="header">
        <div className="header-left">
          <button className="menu-btn" onClick={onMenuToggle}><Menu size={20} /></button>
          <Link to="/" className="logo">
            <span className="logo-icon">🎰</span>
            <span className="logo-text">LuxStake</span>
          </Link>
        </div>

        <div className="header-ticker">
          <div className="ticker-inner">
            🔥 BigWinner hit 250x on Crash &nbsp;|&nbsp; 💎 LuckyAce won $4,200 on Gates of Olympus &nbsp;|&nbsp;
            🎰 ProPlayer hit 50x on Mines &nbsp;|&nbsp; 🏆 TopGambler won $9,500 on Crazy Time &nbsp;|&nbsp;
            🌟 NightRider landed 100x on Sweet Bonanza
          </div>
        </div>

        <div className="header-right">
          {user ? (
            <div className="user-area">
              <Link to="/wallet" className="balance-chip">
                <Wallet size={14} />
                <span>${parseFloat(user.balance).toFixed(2)}</span>
              </Link>
              <div className="user-dropdown-wrap" onMouseLeave={() => setShowDropdown(false)}>
                <button className="user-btn" onMouseEnter={() => setShowDropdown(true)}>
                  <span className="user-avatar">{user.avatar}</span>
                  <span className="user-name">{user.username}</span>
                  <ChevronDown size={14} />
                </button>
                {showDropdown && (
                  <motion.div className="dropdown" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
                    <Link to="/wallet" className="dropdown-item"><Wallet size={14} /> Wallet</Link>
                    <Link to="/profile" className="dropdown-item"><User size={14} /> Profile</Link>
                    <div className="dropdown-divider" />
                    <button className="dropdown-item danger" onClick={logout}><LogOut size={14} /> Logout</button>
                  </motion.div>
                )}
              </div>
            </div>
          ) : (
            <div className="auth-btns">
              <button className="btn-ghost" onClick={openLogin}>Log In</button>
              <button className="btn-gold" onClick={openRegister}>Register</button>
            </div>
          )}
        </div>
      </header>
      {showAuth && <AuthModal mode={authMode} onClose={() => setShowAuth(false)} onSwitchMode={setAuthMode} />}
    </>
  );
}
