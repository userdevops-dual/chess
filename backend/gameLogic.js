/**
 * Chess Engine logic mirrored for backend validation.
 * Simplified for JavaScript.
 */

class ChessEngine {
  static initialBoard() {
    const board = Array(8).fill(null).map(() => Array(8).fill(null));
    const layout = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    for (let i = 0; i < 8; i++) {
      board[1][i] = { type: 'p', color: 'b' };
      board[6][i] = { type: 'p', color: 'w' };
      board[0][i] = { type: layout[i], color: 'b' };
      board[7][i] = { type: layout[i], color: 'w' };
    }
    return board;
  }

  static createInitialState() {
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

  static isOutOfBounds(r, c) {
    return r < 0 || r > 7 || c < 0 || c > 7;
  }

  static getValidMoves(state, r, c) {
    const piece = state.board[r][c];
    if (!piece || piece.color !== state.turn) return [];
    const pseudoMoves = this.getPseudoLegalMoves(state, r, c);
    return pseudoMoves.filter(move => !this.leavesKingInCheck(state, move));
  }

  static getPseudoLegalMoves(state, r, c) {
    const piece = state.board[r][c];
    if (!piece) return [];
    const moves = [];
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
      if (!this.isOutOfBounds(r + dir, c) && !state.board[r + dir][c]) {
        moves.push({ from: { r, c }, to: { r: r + dir, c } });
        if (r === startRow && !state.board[r + 2 * dir][c]) {
          moves.push({ from: { r, c }, to: { r: r + 2 * dir, c } });
        }
      }
      for (const dc of [-1, 1]) {
        if (this.isOutOfBounds(r + dir, c + dc)) continue;
        const target = state.board[r + dir][c + dc];
        if (target && target.color !== color) {
          moves.push({ from: { r, c }, to: { r: r + dir, c: c + dc } });
        }
        if (state.enPassant && state.enPassant.r === r + dir && state.enPassant.c === c + dc) {
          moves.push({ from: { r, c }, to: { r: r + dir, c: c + dc } });
        }
      }
    } else if (type === 'n' || type === 'k') {
      for (const [dr, dc] of directions[type]) {
        const nr = r + dr, nc = c + dc;
        if (!this.isOutOfBounds(nr, nc)) {
          const target = state.board[nr][nc];
          if (!target || target.color !== color) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          }
        }
      }
    } else {
      const dirs = directions[type];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (!this.isOutOfBounds(nr, nc)) {
          const target = state.board[nr][nc];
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

  static leavesKingInCheck(state, move) {
    const nextState = this.makeMove(state, move);
    return this.isInCheck(nextState.board, state.turn);
  }

  static isInCheck(board, color) {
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
    return this.isSquareAttacked(board, kr, kc, color === 'w' ? 'b' : 'w');
  }

  static isSquareAttacked(board, r, c, attackerColor) {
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

  static makeMove(state, move) {
    const board = state.board.map(row => [...row]);
    const { from, to, promotion } = move;
    const piece = board[from.r][from.c];
    if (piece.type === 'p' && state.enPassant && to.r === state.enPassant.r && to.c === state.enPassant.c) {
      board[from.r][to.c] = null;
    }
    board[to.r][to.c] = promotion ? { type: promotion, color: piece.color } : piece;
    board[from.r][from.c] = null;
    return {
      ...state,
      board,
      turn: state.turn === 'w' ? 'b' : 'w',
    };
  }
}

module.exports = ChessEngine;
