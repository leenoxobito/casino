import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext();
const SOCKET_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [betFeed, setBetFeed] = useState([]);
  const [connected, setConnected] = useState(false);

  const connect = useCallback((token) => {
    if (socket?.connected) return;

    const s = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    s.on('connect', () => { setConnected(true); });
    s.on('disconnect', () => { setConnected(false); });
    s.on('connect_error', (err) => { console.warn('Socket error:', err.message); });

    s.on('bet:feed', (data) => {
      setBetFeed(prev => [data, ...prev].slice(0, 15));
    });

    setSocket(s);
  }, []);

  const disconnect = useCallback(() => {
    socket?.disconnect();
    setSocket(null);
    setConnected(false);
  }, [socket]);

  useEffect(() => () => { socket?.disconnect(); }, [socket]);

  return (
    <SocketContext.Provider value={{ socket, connect, disconnect, betFeed, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
