const mongoose = require('mongoose');

const GameSchema = new mongoose.Schema({
  gameId: { type: String, required: true, unique: true },
  players: {
    w: { name: String, socketId: String },
    b: { name: String, socketId: String },
  },
  state: {
    board: [[{ type: { type: String }, color: { type: String } }]],
    turn: { type: String, default: 'w' },
    castling: {
      w: { k: { type: Boolean, default: true }, q: { type: Boolean, default: true } },
      b: { k: { type: Boolean, default: true }, q: { type: Boolean, default: true } },
    },
    enPassant: {
      r: Number,
      c: Number,
    },
    halfMoveClock: { type: Number, default: 0 },
    fullMoveNumber: { type: Number, default: 1 },
  },
  moveHistory: [String],
  status: { type: String, enum: ['waiting', 'playing', 'finished'], default: 'waiting' },
  winner: String, // 'w', 'b', or 'draw'
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Game', GameSchema);
