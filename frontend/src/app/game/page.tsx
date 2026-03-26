'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import ChessBoard from '@/components/ChessBoard';
import { ChessEngine, GameState, Move, Color, PieceType } from '@/lib/chessEngine';
import { ChessAI, Difficulty } from '@/lib/chessAI';
import { useSocket } from '@/lib/useSocket';
import { SoundSystem } from '@/lib/soundSystem';
import { 
  Settings, RotateCcw, Trophy, User, Cpu, Clock, 
  MessageSquare, History, Copy, Share2, Link as LinkIcon 
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function GamePage() {
  const [gameState, setGameState] = useState<GameState>(ChessEngine.createInitialState());
  const [selectedSquare, setSelectedSquare] = useState<{ r: number; c: number } | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [lastMove, setLastMove] = useState<Move | undefined>();
  const [mode, setMode] = useState<'local' | 'ai' | 'online'>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [theme, setTheme] = useState<'classic' | 'dark' | 'wood' | 'neon'>('classic');
  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [timers, setTimers] = useState({ w: 600, b: 600 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [status, setStatus] = useState<string>('White to move (You)');
  const [gameId, setGameId] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<Move | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { createGame, joinGame, makeMove, remoteMove, gameData, isConnected } = useSocket(gameId, 'Player');

  const playSound = (type: 'move' | 'capture' | 'check' | 'game-end') => {
    switch(type) {
      case 'move': SoundSystem.move(); break;
      case 'capture': SoundSystem.capture(); break;
      case 'check': SoundSystem.check(); break;
      case 'game-end': SoundSystem.gameEnd(); break;
    }
  };

  const updateStatus = useCallback((state: GameState) => {
    const gameStatus = ChessEngine.getGameStatus(state);
    if (gameStatus === 'checkmate') {
      setStatus(`Checkmate! ${state.turn === 'w' ? 'Black' : 'White'} wins!`);
      setIsGameOver(true);
      playSound('game-end');
    } else if (gameStatus === 'stalemate' || gameStatus === 'draw') {
      setStatus('Game Draw!');
      setIsGameOver(true);
      playSound('game-end');
    } else {
      const check = ChessEngine.isInCheck(state.board, state.turn);
      setStatus(`${state.turn === 'w' ? 'White' : 'Black'}'s turn${check ? ' (Check!)' : ''}`);
      if (check) playSound('check');
    }
  }, []);

  const handleMove = useCallback((move: Move) => {
    // Check if this is a promotion without a selected piece (Player only)
    const isPlayerTurn = (mode === 'ai' || mode === 'online') ? gameState.turn === playerColor : true;
    if (isPlayerTurn && !move.promotion && 
        gameState.board[move.from.r][move.from.c]?.type === 'p' && 
        (move.to.r === 0 || move.to.r === 7)) {
      setPendingPromotion(move);
      return;
    }

    const isCapture = !!gameState.board[move.to.r][move.to.c];
    const newState = ChessEngine.makeMove(gameState, move);
    
    setGameState(newState);
    setLastMove(move);
    setSelectedSquare(null);
    setLegalMoves([]);
    updateStatus(newState);
    playSound(isCapture ? 'capture' : 'move');

    if (mode === 'online' && gameId) {
      makeMove(gameId, move);
    }
  }, [gameState, mode, playerColor, gameId, makeMove, updateStatus]);

  useEffect(() => {
    if (remoteMove) {
      setGameState(remoteMove.state);
      setLastMove(remoteMove.move);
      updateStatus(remoteMove.state);
    }
  }, [remoteMove, updateStatus]);

  useEffect(() => {
    if (gameData) {
      if (gameData.gameId) setGameId(gameData.gameId);
      if (gameData.color) setPlayerColor(gameData.color);
      if (gameData.state) {
        setGameState(gameData.state);
        updateStatus(gameData.state);
      }
    }
  }, [gameData, updateStatus]);

  const switchSides = () => {
    const newColor = playerColor === 'w' ? 'b' : 'w';
    setPlayerColor(newColor);
    // If it's now the AI's turn, it will trigger via useEffect
  };

  const resetGame = (newMode?: 'local' | 'ai' | 'online') => {
    setGameState(ChessEngine.createInitialState());
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(undefined);
    setIsGameOver(false);
    setStatus('White to move');
    setTimers({ w: 600, b: 600 });
    if (newMode) setMode(newMode);
  };

  const onSquareClick = (r: number, c: number) => {
    if (isGameOver) return;
    if ((mode === 'ai' || mode === 'online') && gameState.turn !== playerColor) return;

    const piece = gameState.board[r][c];
    const move = legalMoves.find(m => m.to.r === r && m.to.c === c);
    
    if (move) {
      handleMove(move);
      return;
    }

    if (piece && piece.color === gameState.turn) {
      setSelectedSquare({ r, c });
      setLegalMoves(ChessEngine.getValidMoves(gameState, r, c));
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  };

  // AI Move with variable thinking delay
  useEffect(() => {
    console.log('Mode:', mode, 'Turn:', gameState.turn, 'Player:', playerColor);
    if (mode === 'ai' && gameState.turn !== playerColor && !isGameOver) {
      const delays: Record<Difficulty, [number, number]> = {
        easy: [500, 1000],
        medium: [1000, 2000],
        hard: [2000, 3000],
        grandmaster: [3000, 5000],
      };
      const [min, max] = delays[difficulty];
      const thinkingTime = Math.floor(Math.random() * (max - min) + min);

      console.log(`AI is thinking for ${thinkingTime}ms...`);
      const timer = setTimeout(() => {
        const bestMove = ChessAI.getBestMove(gameState, difficulty);
        console.log('AI Best Move:', bestMove);
        if (bestMove) {
          // AI automatically promotes to Queen for now
          const piece = gameState.board[bestMove.from.r][bestMove.from.c];
          if (piece?.type === 'p' && (bestMove.to.r === 0 || bestMove.to.r === 7)) {
            bestMove.promotion = 'q';
          }
          handleMove(bestMove);
        }
      }, thinkingTime);
      return () => clearTimeout(timer);
    }
  }, [gameState, mode, playerColor, difficulty, isGameOver, handleMove]);

  useEffect(() => {
    if (isGameOver) return;
    timerRef.current = setInterval(() => {
      setTimers(prev => ({
        ...prev,
        [gameState.turn]: Math.max(0, prev[gameState.turn] - 1)
      }));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState.turn, isGameOver]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-white p-4 md:p-8 flex flex-col items-center">
      <div className="w-full max-w-[1200px] flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
          PRO CHESS ARENA
        </h1>
        <div className="flex gap-4">
          <button 
            title="Switch Sides"
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-blue-400"
            onClick={switchSides}
          >
            <Share2 className="w-6 h-6 rotate-90" />
          </button>
          <button className="p-2 hover:bg-white/10 rounded-full transition-colors"><Settings className="w-6 h-6" /></button>
          <button className="p-2 hover:bg-white/10 rounded-full transition-colors" onClick={() => resetGame()}><RotateCcw className="w-6 h-6" /></button>
        </div>
      </div>

      <div className="w-full max-w-[1200px] grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 flex flex-col items-center gap-4">
          {/* Status Indicator */}
          <div className="w-full text-center py-2 bg-yellow-500/10 rounded-lg border border-yellow-500/20 mb-2">
            <span className="text-yellow-500 font-black tracking-widest uppercase text-sm">
              {isGameOver ? 'Game Over' : (gameState.turn === playerColor ? 'Your Turn' : "Opponent's Turn")}
            </span>
          </div>

          <div className={cn(
            "w-full flex justify-between items-center bg-[#262421] p-3 rounded-lg border border-white/5 shadow-lg transition-all",
            gameState.turn !== playerColor && "ring-2 ring-yellow-400"
          )}>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/20 rounded-full"><Cpu className="w-6 h-6 text-red-400" /></div>
              <div>
                <p className="font-bold">{mode === 'ai' ? `AI (${difficulty.toUpperCase()})` : 'Opponent'}</p>
                <p className="text-xs text-white/50">Rating: 2400</p>
              </div>
            </div>
            <div className={cn("px-4 py-2 rounded font-mono text-2xl bg-black/40", gameState.turn === 'b' && "text-yellow-400 ring-2 ring-yellow-400/50")}>
              {formatTime(timers.b)}
            </div>
          </div>

          <ChessBoard
            state={gameState}
            onMove={handleMove}
            orientation={playerColor}
            lastMove={lastMove}
            legalMoves={legalMoves}
            onSquareClick={onSquareClick}
            selectedSquare={selectedSquare}
            theme={theme}
          />

          <div className={cn(
            "w-full flex justify-between items-center bg-[#262421] p-3 rounded-lg border border-white/5 shadow-lg transition-all",
            gameState.turn === playerColor && "ring-2 ring-yellow-400"
          )}>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-full"><User className="w-6 h-6 text-blue-400" /></div>
              <div>
                <p className="font-bold">You</p>
                <p className="text-xs text-white/50">Rating: 1850</p>
              </div>
            </div>
            <div className={cn("px-4 py-2 rounded font-mono text-2xl bg-black/40", gameState.turn === 'w' && "text-yellow-400 ring-2 ring-yellow-400/50")}>
              {formatTime(timers.w)}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-[#262421] p-6 rounded-xl border border-white/5 shadow-xl">
             <div className="flex items-center gap-2 mb-4 text-white/60">
                <Trophy className="w-5 h-5" />
                <span className="text-sm font-semibold tracking-wider">GAME STATUS</span>
             </div>
             <p className="text-2xl font-bold mb-4">{status}</p>
             <div className="grid grid-cols-2 gap-2">
                <button className="py-3 bg-white/10 hover:bg-white/20 rounded-lg font-bold transition-all">Resign</button>
                <button className="py-3 bg-white/10 hover:bg-white/20 rounded-lg font-bold transition-all">Draw</button>
             </div>
          </div>

          <div className="flex-1 bg-[#262421] rounded-xl border border-white/5 flex flex-col overflow-hidden">
             <div className="p-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-yellow-400" />
                  <span className="font-bold">Move History</span>
                </div>
             </div>
             <div className="flex-1 overflow-y-auto p-4 font-mono text-sm">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-white/40">
                   {gameState.moveHistory.map((m, i) => (
                     <span key={i}>{i % 2 === 0 ? `${Math.floor(i/2)+1}. ` : ''}{m}</span>
                   ))}
                </div>
             </div>
          </div>

          <div className="bg-[#262421] rounded-xl border border-white/5 p-4 flex flex-col gap-4">
             {mode === 'ai' && (
               <div className="flex flex-col gap-2">
                 <p className="text-xs text-white/40 font-bold uppercase tracking-wider">Select Difficulty</p>
                 <div className="grid grid-cols-2 gap-2">
                   {(['easy', 'medium', 'hard', 'grandmaster'] as Difficulty[]).map(d => (
                     <button
                       key={d}
                       onClick={() => setDifficulty(d)}
                       className={cn(
                         "py-2 rounded-lg text-xs font-bold transition-all",
                         difficulty === d ? "bg-yellow-500 text-black" : "bg-white/5 hover:bg-white/10"
                       )}
                     >
                       {d.toUpperCase()}
                     </button>
                   ))}
                 </div>
               </div>
             )}

             <div className="flex gap-4">
                <button 
                  onClick={() => resetGame('ai')} 
                  className={cn("flex-1 py-2 rounded-lg text-sm font-bold transition-all", mode === 'ai' ? "bg-yellow-500 text-black" : "bg-white/5 hover:bg-white/10")}
                >
                  Play AI
                </button>
                <button 
                  onClick={() => resetGame('local')} 
                  className={cn("flex-1 py-2 rounded-lg text-sm font-bold transition-all", mode === 'local' ? "bg-yellow-500 text-black" : "bg-white/5 hover:bg-white/10")}
                >
                  Local
                </button>
                <button 
                  onClick={() => {
                    resetGame('online');
                    if (!gameId) createGame();
                  }} 
                  className={cn("flex-1 py-2 rounded-lg text-sm font-bold transition-all", mode === 'online' ? "bg-yellow-500 text-black" : "bg-white/5 hover:bg-white/10")}
                >
                  PvP
                </button>
             </div>

             {mode === 'online' && gameId && (
               <div className="p-3 bg-black/20 rounded-lg border border-white/5">
                 <p className="text-xs text-white/40 mb-2 font-bold uppercase tracking-wider">Share Game Link</p>
                 <div className="flex items-center gap-2">
                   <div className="flex-1 bg-white/5 p-2 rounded text-xs font-mono truncate">
                     {typeof window !== 'undefined' ? `${window.location.host}/game?id=${gameId}` : gameId}
                   </div>
                   <button 
                    onClick={() => navigator.clipboard.writeText(`${window.location.origin}/game?id=${gameId}`)}
                    className="p-2 hover:bg-white/10 rounded transition-colors"
                   >
                     <Copy className="w-4 h-4 text-yellow-500" />
                   </button>
                 </div>
               </div>
             )}

             <div className="flex items-center gap-2 bg-black/20 p-2 rounded-lg">
                <MessageSquare className="w-5 h-5 text-white/40" />
                <input type="text" placeholder="Send a message..." className="bg-transparent border-none outline-none text-sm flex-1" />
             </div>
          </div>
        </div>
      </div>

      {/* Promotion Modal */}
      {pendingPromotion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[#262421] p-8 rounded-2xl border border-white/10 shadow-2xl flex flex-col items-center gap-6">
            <h2 className="text-xl font-bold text-yellow-500 uppercase tracking-widest">Select Promotion</h2>
            <div className="flex gap-4">
              {(['q', 'r', 'b', 'n'] as PieceType[]).map(type => (
                <button
                  key={type}
                  onClick={() => {
                    handleMove({ ...pendingPromotion, promotion: type });
                    setPendingPromotion(null);
                  }}
                  className="w-16 h-16 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-center transition-all hover:scale-110 active:scale-95"
                >
                  <span className={cn("text-2xl font-bold", gameState.turn === 'w' ? 'text-white' : 'text-zinc-500')}>
                    {type.toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
            <button 
              onClick={() => { setPendingPromotion(null); setSelectedSquare(null); setLegalMoves([]); }}
              className="text-white/40 hover:text-white transition-colors text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
