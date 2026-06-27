import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, MessageCircle, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../api';
import './LiveChat.css';

export default function LiveChat({ floating = false }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    api.get('/chat/messages').then(res => setMessages(res.data.messages)).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!socket) return;
    const handler = (msg) => {
      setMessages(prev => [...prev, msg]);
      if (floating && !open) setUnread(u => u + 1);
    };
    socket.on('chat:message', handler);
    return () => socket.off('chat:message', handler);
  }, [socket, open, floating]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = () => {
    if (!input.trim() || !socket || !user) return;
    socket.emit('chat:send', { message: input.trim(), room: 'general' });
    setInput('');
  };

  const handleOpen = () => { setOpen(true); setUnread(0); };

  const chatBody = (
    <div className="chat-container">
      <div className="chat-header">
        <div className="chat-title"><MessageCircle size={16} /><span>Live Chat</span><span className="online-dot" /></div>
        {floating && <button className="chat-close-btn" onClick={() => setOpen(false)}><X size={16} /></button>}
      </div>

      <div className="chat-messages">
        {messages.length === 0 && <p className="chat-empty">No messages yet. Be the first! 👋</p>}
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div key={msg.id} className={`chat-msg ${msg.user_id === user?.id ? 'own' : ''}`}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <span className="msg-avatar">{msg.avatar}</span>
              <div className="msg-body">
                <span className="msg-username">{msg.username}</span>
                <p className="msg-text">{msg.message}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-row">
        {user ? (
          <>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              placeholder="Type a message..."
              className="chat-input"
              maxLength={300}
            />
            <button className="chat-send-btn" onClick={send} disabled={!input.trim()}><Send size={16} /></button>
          </>
        ) : (
          <p className="chat-login-msg">🔒 Log in to chat</p>
        )}
      </div>
    </div>
  );

  if (floating) {
    return (
      <>
        <AnimatePresence>
          {open && (
            <motion.div className="chat-float-box" initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}>
              {chatBody}
            </motion.div>
          )}
        </AnimatePresence>
        <button className="chat-fab" onClick={open ? () => setOpen(false) : handleOpen}>
          <MessageCircle size={22} />
          {unread > 0 && <span className="unread-badge">{unread}</span>}
        </button>
      </>
    );
  }

  return chatBody;
}
