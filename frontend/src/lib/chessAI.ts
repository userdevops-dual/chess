import { ChessEngine, GameState, Board, Move, Piece, PieceType } from './chessEngine';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'grandmaster';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000
};

const PAWN_PST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
];

const KNIGHT_PST = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];

const BISHOP_PST = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5, 10, 10,  5,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
];

const ROOK_PST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [5, 10, 10, 10, 10, 10, 10,  5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  5,  5,  0,  0,  0]
];

const QUEEN_PST = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,  0,  5,  5,  5,  5,  0, -5],
  [0,  0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  0,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20]
];

const KING_PST = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20, 20,  0,  0,  0,  0, 20, 20],
  [20, 30, 10,  0,  0, 10, 30, 20]
];

const PST: Record<PieceType, number[][]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_PST
};

export class ChessAI {
  private static DIFFICULTY_DEPTHS: Record<Difficulty, number> = {
    easy: 1,
    medium: 2,
    hard: 3,
    grandmaster: 4
  };

  static getBestMove(state: GameState, difficulty: Difficulty): Move | null {
    const depth = this.DIFFICULTY_DEPTHS[difficulty];
    const moves = ChessEngine.getAllValidMoves(state);
    if (moves.length === 0) return null;

    let bestMove = null;
    const isMaximizing = state.turn === 'w';
    let bestValue = isMaximizing ? -Infinity : Infinity;
    
    // Shuffle moves to add variety
    moves.sort(() => Math.random() - 0.5);

    for (const move of moves) {
      const newState = ChessEngine.makeMove(state, move, true);
      const boardValue = this.minimax(newState, depth - 1, -Infinity, Infinity, !isMaximizing);
      if (isMaximizing) {
        if (boardValue > bestValue) {
          bestValue = boardValue;
          bestMove = move;
        }
      } else {
        if (boardValue < bestValue) {
          bestValue = boardValue;
          bestMove = move;
        }
      }
    }

    return bestMove;
  }

  static minimax(state: GameState, depth: number, alpha: number, beta: number, isMaximizing: boolean): number {
    if (depth === 0) return this.evaluateBoard(state.board);

    const moves = ChessEngine.getAllValidMoves(state);
    if (moves.length === 0) {
      if (ChessEngine.isInCheck(state.board, state.turn)) {
         return isMaximizing ? -100000 : 100000;
      }
      return 0; // Stalemate
    }

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const newState = ChessEngine.makeMove(state, move, true);
        const evaluation = this.minimax(newState, depth - 1, alpha, beta, false);
        maxEval = Math.max(maxEval, evaluation);
        alpha = Math.max(alpha, evaluation);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const newState = ChessEngine.makeMove(state, move, true);
        const evaluation = this.minimax(newState, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, evaluation);
        beta = Math.min(beta, evaluation);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  static evaluateBoard(board: Board): number {
    let totalEvaluation = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        totalEvaluation += this.getPieceValue(board[r][c], r, c);
      }
    }
    return totalEvaluation;
  }

  private static getPieceValue(piece: Piece | null, r: number, c: number): number {
    if (!piece) return 0;

    const { type, color } = piece;
    let val = PIECE_VALUES[type];

    // Add positional value from PST
    const pst = PST[type];
    const pstVal = color === 'w' ? pst[r][c] : pst[7 - r][c];
    val += pstVal;

    return color === 'w' ? val : -val;
  }
}
