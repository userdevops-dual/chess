export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  type: PieceType;
  color: Color;
}

export type Board = (Piece | null)[][];

export interface Move {
  from: { r: number; c: number };
  to: { r: number; c: number };
  promotion?: PieceType;
}

export interface GameState {
  board: Board;
  turn: Color;
  castling: {
    w: { k: boolean; q: boolean };
    b: { k: boolean; q: boolean };
  };
  enPassant: { r: number; c: number } | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  moveHistory: string[];
}

export class ChessEngine {
  static initialBoard(): Board {
    const board: Board = Array(8).fill(null).map(() => Array(8).fill(null));
    const layout: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

    for (let i = 0; i < 8; i++) {
      board[1][i] = { type: 'p', color: 'b' };
      board[6][i] = { type: 'p', color: 'w' };
      board[0][i] = { type: layout[i], color: 'b' };
      board[7][i] = { type: layout[i], color: 'w' };
    }

    return board;
  }

  static createInitialState(): GameState {
    return {
      board: this.initialBoard(),
      turn: 'w',
      castling: {
        w: { k: true, q: true },
        b: { k: true, q: true },
      },
      enPassant: null,
      halfMoveClock: 0,
      fullMoveNumber: 1,
      moveHistory: [],
    };
  }

  static isOutOfBounds(r: number, c: number): boolean {
    return r < 0 || r > 7 || c < 0 || c > 7;
  }

  static getPiece(board: Board, r: number, c: number): Piece | null {
    if (this.isOutOfBounds(r, c)) return null;
    return board[r][c];
  }

  static getValidMoves(state: GameState, r: number, c: number): Move[] {
    const piece = this.getPiece(state.board, r, c);
    if (!piece || piece.color !== state.turn) return [];

    const pseudoMoves = this.getPseudoLegalMoves(state, r, c);
    return pseudoMoves.filter(move => !this.leavesKingInCheck(state, move));
  }

  static getPseudoLegalMoves(state: GameState, r: number, c: number): Move[] {
    const piece = this.getPiece(state.board, r, c);
    if (!piece) return [];

    const moves: Move[] = [];
    const { type, color } = piece;
    const directions = {
      n: [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]],
      b: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
      r: [[-1, 0], [1, 0], [0, -1], [0, 1]],
      q: [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]],
      k: [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]],
    };

    if (type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const promoRow = color === 'w' ? 0 : 7;

      // Forward move
      const nextR = r + dir;
      if (!this.isOutOfBounds(nextR, c) && !this.getPiece(state.board, nextR, c)) {
        if (nextR === promoRow) {
          ['q', 'r', 'b', 'n'].forEach(p => moves.push({ from: { r, c }, to: { r: nextR, c }, promotion: p as PieceType }));
        } else {
          moves.push({ from: { r, c }, to: { r: nextR, c } });
          if (r === startRow && !this.getPiece(state.board, r + 2 * dir, c)) {
            moves.push({ from: { r, c }, to: { r: r + 2 * dir, c } });
          }
        }
      }

      // Captures
      for (const dc of [-1, 1]) {
        const nr = r + dir, nc = c + dc;
        if (this.isOutOfBounds(nr, nc)) continue;
        const target = this.getPiece(state.board, nr, nc);
        if (target && target.color !== color) {
          if (nr === promoRow) {
            ['q', 'r', 'b', 'n'].forEach(p => moves.push({ from: { r, c }, to: { r: nr, c: nc }, promotion: p as PieceType }));
          } else {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          }
        }
        if (state.enPassant && state.enPassant.r === nr && state.enPassant.c === nc) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        }
      }
    } else if (type === 'n' || type === 'k') {
      for (const [dr, dc] of directions[type]) {
        const nr = r + dr, nc = c + dc;
        if (!this.isOutOfBounds(nr, nc)) {
          const target = this.getPiece(state.board, nr, nc);
          if (!target || target.color !== color) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          }
        }
      }
      if (type === 'k') {
        const row = color === 'w' ? 7 : 0;
        if (r === row && c === 4) {
          if (state.castling[color].k && 
              !this.getPiece(state.board, row, 5) && 
              !this.getPiece(state.board, row, 6) &&
              !this.isSquareAttacked(state.board, row, 4, color === 'w' ? 'b' : 'w') &&
              !this.isSquareAttacked(state.board, row, 5, color === 'w' ? 'b' : 'w')) {
            moves.push({ from: { r, c }, to: { r: row, c: 6 } });
          }
          if (state.castling[color].q && 
              !this.getPiece(state.board, row, 3) && 
              !this.getPiece(state.board, row, 2) && 
              !this.getPiece(state.board, row, 1) &&
              !this.isSquareAttacked(state.board, row, 4, color === 'w' ? 'b' : 'w') &&
              !this.isSquareAttacked(state.board, row, 3, color === 'w' ? 'b' : 'w')) {
            moves.push({ from: { r, c }, to: { r: row, c: 2 } });
          }
        }
      }
    } else {
      const dirs = directions[type as 'r' | 'b' | 'q'];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (!this.isOutOfBounds(nr, nc)) {
          const target = this.getPiece(state.board, nr, nc);
          if (!target) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          } else {
            if (target.color !== color) moves.push({ from: { r, c }, to: { r: nr, c: nc } });
            break;
          }
          nr += dr; nc += dc;
        }
      }
    }
    return moves;
  }

  static leavesKingInCheck(state: GameState, move: Move): boolean {
    const nextState = this.makeMove(state, move, true);
    return this.isInCheck(nextState.board, state.turn);
  }

  static isInCheck(board: Board, color: Color): boolean {
    let kr = -1, kc = -1;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'k' && p.color === color) {
          kr = r; kc = c; break;
        }
      }
      if (kr !== -1) break;
    }
    if (kr === -1) return false;
    return this.isSquareAttacked(board, kr, kc, color === 'w' ? 'b' : 'w');
  }

  static isSquareAttacked(board: Board, r: number, c: number, attackerColor: Color): boolean {
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const p = board[i][j];
        if (p && p.color === attackerColor) {
           if (p.type === 'n') {
             const dr = Math.abs(i - r), dc = Math.abs(j - c);
             if ((dr === 2 && dc === 1) || (dr === 1 && dc === 2)) return true;
           } else if (p.type === 'k') {
             if (Math.abs(i - r) <= 1 && Math.abs(j - c) <= 1) return true;
           } else if (p.type === 'p') {
             const dir = attackerColor === 'w' ? -1 : 1;
             if (i + dir === r && Math.abs(j - c) === 1) return true;
           } else {
             const dirs = (p.type === 'r') ? [[-1, 0], [1, 0], [0, -1], [0, 1]] :
                          (p.type === 'b') ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] :
                          [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];
             for (const [dr, dc] of dirs) {
               let nr = i + dr, nc = j + dc;
               while (!this.isOutOfBounds(nr, nc)) {
                 if (nr === r && nc === c) return true;
                 if (board[nr][nc]) break;
                 nr += dr; nc += dc;
               }
             }
           }
        }
      }
    }
    return false;
  }

  static makeMove(state: GameState, move: Move, skipNotation: boolean = false): GameState {
    const board = state.board.map(row => [...row]);
    const { from, to, promotion } = move;
    const piece = board[from.r][from.c]!;
    const target = board[to.r][to.c];
    
    // Generate PGN notation before board update
    let notation = '';
    if (!skipNotation) {
      if (piece.type === 'k' && Math.abs(from.c - to.c) === 2) {
        notation = to.c === 6 ? 'O-O' : 'O-O-O';
      } else {
        if (piece.type !== 'p') notation += piece.type.toUpperCase();
        if (target || (piece.type === 'p' && to.c !== from.c)) {
          if (piece.type === 'p') notation += String.fromCharCode(97 + from.c);
          notation += 'x';
        }
        notation += String.fromCharCode(97 + to.c) + (8 - to.r);
        if (promotion) notation += '=' + promotion.toUpperCase();
      }
    }

    if (piece.type === 'p' && state.enPassant && to.r === state.enPassant.r && to.c === state.enPassant.c) {
      board[from.r][to.c] = null;
    }

    board[to.r][to.c] = promotion ? { type: promotion, color: piece.color } : piece;
    board[from.r][from.c] = null;

    if (piece.type === 'k' && Math.abs(from.c - to.c) === 2) {
      const rookCol = to.c === 6 ? 7 : 0;
      const newRookCol = to.c === 6 ? 5 : 3;
      board[from.r][newRookCol] = board[from.r][rookCol];
      board[from.r][rookCol] = null;
    }

    const nextTurn = state.turn === 'w' ? 'b' : 'w';
    if (!skipNotation && this.isInCheck(board, nextTurn)) {
      const moves = this.getAllValidMoves({ ...state, board, turn: nextTurn });
      notation += moves.length === 0 ? '#' : '+';
    }

    const newState: GameState = {
      ...state,
      board,
      turn: nextTurn,
      fullMoveNumber: state.turn === 'b' ? state.fullMoveNumber + 1 : state.fullMoveNumber,
      halfMoveClock: (piece.type === 'p' || target) ? 0 : state.halfMoveClock + 1,
      enPassant: (piece.type === 'p' && Math.abs(from.r - to.r) === 2) ? { r: (from.r + to.r) / 2, c: from.c } : null,
      castling: { ...state.castling, w: { ...state.castling.w }, b: { ...state.castling.b } },
      moveHistory: skipNotation ? state.moveHistory : [...state.moveHistory, notation],
    };

    if (piece.type === 'k') newState.castling[piece.color] = { k: false, q: false };
    if (piece.type === 'r') {
      if (from.c === 0) newState.castling[piece.color].q = false;
      if (from.c === 7) newState.castling[piece.color].k = false;
    }
    return newState;
  }

  static getGameStatus(state: GameState): 'playing' | 'checkmate' | 'stalemate' | 'draw' {
    const moves = this.getAllValidMoves(state);
    if (moves.length === 0) {
      if (this.isInCheck(state.board, state.turn)) return 'checkmate';
      return 'stalemate';
    }
    if (state.halfMoveClock >= 100) return 'draw';
    return 'playing';
  }

  static getAllValidMoves(state: GameState): Move[] {
    const allMoves: Move[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = state.board[r][c];
        if (piece && piece.color === state.turn) {
          allMoves.push(...this.getValidMoves(state, r, c));
        }
      }
    }
    return allMoves;
  }
}
