const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { v4: uuidv4 } = require('uuid');
const Game = require('./models/Game');
const ChessEngine = require('./gameLogic');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // In production, replace with frontend URL
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pro-chess-arena';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Socket.io Logic
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('createGame', async ({ playerName }) => {
    const gameId = uuidv4().slice(0, 8).toUpperCase();
    const initialState = ChessEngine.createInitialState();
    
    const game = new Game({
      gameId,
      players: {
        w: { name: playerName, socketId: socket.id },
      },
      state: initialState,
      status: 'waiting',
    });

    await game.save();
    socket.join(gameId);
    socket.emit('gameCreated', { gameId, color: 'w' });
  });

  socket.on('joinGame', async ({ gameId, playerName }) => {
    const game = await Game.findOne({ gameId });
    if (!game) {
      return socket.emit('error', 'Game not found');
    }
    if (game.status !== 'waiting') {
      return socket.emit('error', 'Game already started or finished');
    }

    game.players.b = { name: playerName, socketId: socket.id };
    game.status = 'playing';
    await game.save();

    socket.join(gameId);
    io.to(gameId).emit('gameStarted', game);
  });

  socket.on('makeMove', async ({ gameId, move }) => {
    const game = await Game.findOne({ gameId });
    if (!game || game.status !== 'playing') return;

    // Server-side validation
    const validMoves = ChessEngine.getValidMoves(game.state, move.from.r, move.from.c);
    const isValid = validMoves.some(m => m.to.r === move.to.r && m.to.c === move.to.c);

    if (!isValid) {
      return socket.emit('error', 'Invalid move');
    }

    // Apply move
    const newState = ChessEngine.makeMove(game.state, move);
    game.state = newState;
    game.moveHistory.push(`${move.from.r},${move.from.c}-${move.to.r},${move.to.c}`);
    
    // Check game status (mate, etc.)
    // For brevity, using a simple status update. Real engine would check status here.
    
    await game.save();
    io.to(gameId).emit('moveMade', { move, state: game.state });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
