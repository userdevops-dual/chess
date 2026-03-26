'use client';

import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { GameState, Move } from './chessEngine';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5002';

export const useSocket = (gameId: string | null, playerName: string) => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [remoteMove, setRemoteMove] = useState<{ move: Move; state: GameState } | null>(null);
  const [gameData, setGameData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to socket server');
    });

    socket.on('gameCreated', (data) => {
      setGameData(data);
    });

    socket.on('gameStarted', (data) => {
      setGameData(data);
    });

    socket.on('moveMade', (data) => {
      setRemoteMove(data);
    });

    socket.on('error', (msg) => {
      setError(msg);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const createGame = () => {
    socketRef.current?.emit('createGame', { playerName });
  };

  const joinGame = (id: string) => {
    socketRef.current?.emit('joinGame', { gameId: id, playerName });
  };

  const makeMove = (id: string, move: Move) => {
    socketRef.current?.emit('makeMove', { gameId: id, move });
  };

  return {
    isConnected,
    createGame,
    joinGame,
    makeMove,
    remoteMove,
    gameData,
    error,
  };
};
