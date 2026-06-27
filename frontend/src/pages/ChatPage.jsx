import React from 'react';
import LiveChat from '../components/chat/LiveChat';
import './ChatPage.css';

export default function ChatPage() {
  return (
    <div className="chat-page">
      <h1>💬 Live Chat</h1>
      <p className="chat-page-sub">Chat with other players in real time</p>
      <div className="chat-page-body">
        <LiveChat floating={false} />
      </div>
    </div>
  );
}
