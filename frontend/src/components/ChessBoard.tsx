'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChessEngine, Board, Piece, Move, Color, GameState } from '@/lib/chessEngine';
import { ChessAI, Difficulty } from '@/lib/chessAI';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PIECE_IMAGES: Record<string, string> = {
  'w-p': 'https://upload.wikimedia.org/wikipedia/commons/4/45/Chess_plt45.svg',
  'w-n': 'https://upload.wikimedia.org/wikipedia/commons/7/70/Chess_nlt45.svg',
  'w-b': 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Chess_blt45.svg',
  'w-r': 'https://upload.wikimedia.org/wikipedia/commons/7/72/Chess_rlt45.svg',
  'w-q': 'https://upload.wikimedia.org/wikipedia/commons/1/15/Chess_qlt45.svg',
  'w-k': 'https://upload.wikimedia.org/wikipedia/commons/4/42/Chess_klt45.svg',
  'b-p': 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Chess_pdt45.svg',
  'b-n': 'https://upload.wikimedia.org/wikipedia/commons/e/ef/Chess_ndt45.svg',
  'b-b': 'https://upload.wikimedia.org/wikipedia/commons/9/98/Chess_bdt45.svg',
  'b-r': 'https://upload.wikimedia.org/wikipedia/commons/f/ff/Chess_rdt45.svg',
  'b-q': 'https://upload.wikimedia.org/wikipedia/commons/4/47/Chess_qdt45.svg',
  'b-k': 'https://upload.wikimedia.org/wikipedia/commons/f/f0/Chess_kdt45.svg',
};

interface ChessBoardProps {
  state: GameState;
  onMove: (move: Move) => void;
  orientation: Color;
  lastMove?: Move;
  legalMoves: Move[];
  onSquareClick: (r: number, c: number) => void;
  selectedSquare: { r: number; c: number } | null;
  theme: 'classic' | 'dark' | 'wood' | 'neon';
}

const THEMES = {
  classic: { light: 'bg-[#eeeed2]', dark: 'bg-[#769656]', highlight: 'bg-yellow-200/50' },
  dark: { light: 'bg-[#312e2b]', dark: 'bg-[#262421]', highlight: 'bg-[#403d39]' },
  wood: { light: 'bg-[#f0d9b5]', dark: 'bg-[#b58863]', highlight: 'bg-orange-200/50' },
  neon: { light: 'bg-[#1a1a1a]', dark: 'bg-[#0a0a0a]', highlight: 'bg-cyan-500/30' },
};

export default function ChessBoard({
  state,
  onMove,
  orientation,
  lastMove,
  legalMoves,
  onSquareClick,
  selectedSquare,
  theme,
}: ChessBoardProps) {
  const { board } = state;
  const currentTheme = THEMES[theme];

    const renderSquare = (r: number, c: number) => {
    const isDark = (r + c) % 2 === 1;
    const piece = board[r][c];
    const isSelected = selectedSquare?.r === r && selectedSquare?.c === c;
    const isLegalTarget = legalMoves.some(m => m.to.r === r && m.to.c === c);
    const isCapture = isLegalTarget && piece !== null;
    const isLastMove = lastMove && (
      (lastMove.from.r === r && lastMove.from.c === c) || 
      (lastMove.to.r === r && lastMove.to.c === c)
    );
    const isKingInCheck = piece?.type === 'k' && ChessEngine.isInCheck(board, piece.color);

    return (
      <div
        key={`${r}-${c}`}
        className={cn(
          'relative w-full aspect-square flex items-center justify-center cursor-pointer select-none transition-colors duration-200',
          isDark ? currentTheme.dark : currentTheme.light,
          isSelected && 'bg-yellow-400/60',
          !isSelected && isLastMove && 'bg-yellow-200/40',
          isLegalTarget && isCapture && 'bg-red-500/40' // Capture highlight
        )}
        onClick={() => onSquareClick(r, c)}
      >
        {/* Row/Col labels */}
        {(orientation === 'w' ? c === 0 : c === 7) && (
          <span className={cn('absolute top-0.5 left-0.5 text-[10px] font-bold opacity-50', isDark ? 'text-white' : 'text-black')}>
            {8 - r}
          </span>
        )}
        {(orientation === 'w' ? r === 7 : r === 0) && (
          <span className={cn('absolute bottom-0.5 right-0.5 text-[10px] font-bold opacity-50', isDark ? 'text-white' : 'text-black')}>
            {String.fromCharCode(97 + c)}
          </span>
        )}

        {/* Legal move indicator (Green Circle) */}
        {isLegalTarget && !isCapture && (
          <div className="absolute z-10 w-4 h-4 rounded-full bg-green-500/40 shadow-[0_0_10px_rgba(34,197,94,0.3)]" />
        )}

        {/* Piece */}
        <AnimatePresence mode="popLayout">
          {piece && (
            <motion.div
              key={`${piece.color}-${piece.type}-${r}-${c}`}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ 
                scale: 1, 
                opacity: 1,
                boxShadow: isKingInCheck ? '0 0 15px 5px rgba(239, 68, 68, 0.7)' : 'none'
              }}
              exit={{ scale: 0.5, opacity: 0 }}
              whileHover={{ scale: 1.1, filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.4))' }}
              transition={{ 
                type: 'spring', 
                stiffness: 400, 
                damping: 25,
                duration: 0.3 // 300ms
              }}
              className={cn(
                "w-[90%] h-[90%] z-20 flex items-center justify-center rounded-full",
                isKingInCheck && "border-4 border-red-500 shadow-[0_0_10px_red]"
              )}
            >
              <img
                src={PIECE_IMAGES[`${piece.color}-${piece.type}`]}
                alt={`${piece.color} ${piece.type}`}
                className="w-full h-full"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const rows = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div className="w-full max-w-[600px] border-4 border-[#312e2b] rounded-sm overflow-hidden shadow-2xl">
      <div className="grid grid-cols-8">
        {rows.map(r => cols.map(c => renderSquare(r, c)))}
      </div>
    </div>
  );
}
