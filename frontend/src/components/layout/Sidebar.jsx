import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, Gamepad2, Tv2, Trophy, Gift, Wallet,
  MessageCircle, Star, Zap, ChevronRight, X
} from 'lucide-react';
import './Sidebar.css';

const NAV = [
  { label: 'Home',        icon: Home,          to: '/' },
  { label: 'Casino',      icon: Gamepad2,       to: '/lobby' },
  { label: 'Live Casino', icon: Tv2,            to: '/lobby?category=live' },
  { label: 'Originals',   icon: Zap,            to: '/lobby?category=originals' },
  { label: 'Sports',      icon: Star,           to: '/lobby?category=sports' },
  { label: 'Promotions',  icon: Gift,           to: '/promotions' },
  { label: 'Leaderboard', icon: Trophy,         to: '/leaderboard' },
  { label: 'Wallet',      icon: Wallet,         to: '/wallet' },
  { label: 'Live Chat',   icon: MessageCircle,  to: '/chat' },
];

const VIP_LEVELS = [
  { label: 'Bronze',   color: '#cd7f32' },
  { label: 'Silver',   color: '#c0c0c0' },
  { label: 'Gold',     color: '#f5c518' },
  { label: 'Platinum', color: '#8b5cf6' },
  { label: 'Diamond',  color: '#06b6d4' },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {open && (
          <motion.div className="sidebar-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
        )}
      </AnimatePresence>

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-header">
          <span className="sidebar-brand">🎰 LuxStake</span>
          <button className="sidebar-close" onClick={onClose}><X size={18} /></button>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-section-label">MENU</p>
          {NAV.map(({ label, icon: Icon, to }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={onClose}>
              <Icon size={18} />
              <span>{label}</span>
              <ChevronRight size={14} className="nav-arrow" />
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-vip">
          <p className="nav-section-label">VIP LEVELS</p>
          {VIP_LEVELS.map(({ label, color }) => (
            <div key={label} className="vip-row">
              <span className="vip-dot" style={{ background: color }} />
              <span>{label}</span>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <p className="responsible-text">🛡️ Play Responsibly · 18+</p>
        </div>
      </aside>
    </>
  );
}
