import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import Header from './components/layout/Header';
import Sidebar from './components/layout/Sidebar';
import LiveChat from './components/chat/LiveChat';
import Home from './pages/Home';
import Lobby from './pages/Lobby';
import GameRouter from './pages/games/GameRouter';
import WalletPage from './pages/WalletPage';
import Promotions from './pages/Promotions';
import Leaderboard from './pages/Leaderboard';
import ChatPage from './pages/ChatPage';
import Profile from './pages/Profile';
import AdminPanel from './pages/admin/AdminPanel';
import './index.css';

function AppInner() {
  const { user } = useAuth();
  const { connect, disconnect } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('casino_token');
    if (token && user) connect(token);
    else disconnect();
  }, [user]);

  return (
    <BrowserRouter>
      <div className="app-layout">
        <Header onMenuToggle={() => setSidebarOpen(v => !v)} />
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="main-content">
          <Routes>
            <Route path="/"            element={<Home />} />
            <Route path="/lobby"       element={<Lobby />} />
            <Route path="/game/:slug"  element={<GameRouter />} />
            <Route path="/wallet"      element={<WalletPage />} />
            <Route path="/promotions"  element={<Promotions />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/chat"        element={<ChatPage />} />
            <Route path="/profile"     element={<Profile />} />
            <Route path="/admin"       element={<AdminPanel />} />
            <Route path="*"            element={<Home />} />
          </Routes>
        </main>
        <LiveChat floating={true} />
      </div>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1a2236', color: '#f1f5f9', border: '1px solid #1e2d47', fontSize: '13px' },
          success: { iconTheme: { primary: '#f5c518', secondary: '#0a0e1a' } },
        }}
      />
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <AppInner />
      </SocketProvider>
    </AuthProvider>
  );
}
