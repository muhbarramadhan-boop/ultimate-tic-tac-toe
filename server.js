const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['polling'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000
});

app.use(express.static('public'));

const rooms = {};

function createEmptySmallBoard() {
  return [
    ['', '', ''],
    ['', '', ''],
    ['', '', '']
  ];
}

function createEmptyBigBoard() {
  return Array(3).fill(null).map(() => Array(3).fill(null));
}

function createGameState() {
  const smallBoards = [];
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      smallBoards.push({
        board: createEmptySmallBoard(),
        winner: null,
        isFull: false
      });
    }
  }
  return {
    smallBoards,
    bigBoard: createEmptyBigBoard(),
    currentPlayer: 'X',
    activeBoard: null,
    moveCount: 0,
    winner: null,
    players: []
  };
}

function checkSmallBoardWinner(board) {
  const lines = [
    [[0,0],[0,1],[0,2]], [[1,0],[1,1],[1,2]], [[2,0],[2,1],[2,2]],
    [[0,0],[1,0],[2,0]], [[0,1],[1,1],[2,1]], [[0,2],[1,2],[2,2]],
    [[0,0],[1,1],[2,2]], [[0,2],[1,1],[2,0]]
  ];
  for (const line of lines) {
    const [a, b, c] = line;
    if (board[a[0]][a[1]] && board[a[0]][a[1]] === board[b[0]][b[1]] && board[a[0]][a[1]] === board[c[0]][c[1]]) {
      return board[a[0]][a[1]];
    }
  }
  return null;
}

function isSmallBoardFull(board) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (board[r][c] === '') return false;
    }
  }
  return true;
}

function checkBigBoardWinner(bigBoard) {
  const lines = [
    [[0,0],[0,1],[0,2]], [[1,0],[1,1],[1,2]], [[2,0],[2,1],[2,2]],
    [[0,0],[1,0],[2,0]], [[0,1],[1,1],[2,1]], [[0,2],[1,2],[2,2]],
    [[0,0],[1,1],[2,2]], [[0,2],[1,1],[2,0]]
  ];
  for (const line of lines) {
    const [a, b, c] = line;
    if (bigBoard[a[0]][a[1]] && bigBoard[a[0]][a[1]] === bigBoard[b[0]][b[1]] && bigBoard[a[0]][a[1]] === bigBoard[c[0]][c[1]]) {
      return bigBoard[a[0]][a[1]];
    }
  }
  return null;
}

function processMove(game, bigRow, bigCol, smallRow, smallCol) {
  if (game.winner) return { error: 'Game is already over.' };

  const smallBoardIndex = bigRow * 3 + bigCol;
  if (game.activeBoard !== null && game.activeBoard !== smallBoardIndex) {
    return { error: 'You must play in the highlighted board.' };
  }

  const sb = game.smallBoards[smallBoardIndex];
  if (sb.winner || sb.isFull) {
    return { error: 'This board is already completed. Play elsewhere.' };
  }

  if (sb.board[smallRow][smallCol] !== '') return { error: 'Cell already taken.' };

  sb.board[smallRow][smallCol] = game.currentPlayer;
  game.moveCount++;

  const sbWinner = checkSmallBoardWinner(sb.board);
  if (sbWinner) {
    sb.winner = sbWinner;
    game.bigBoard[bigRow][bigCol] = sbWinner;
    const bgWinner = checkBigBoardWinner(game.bigBoard);
    if (bgWinner) {
      game.winner = bgWinner;
      game.activeBoard = null;
      return { success: true };
    }
  }

  if (!sb.winner && isSmallBoardFull(sb.board)) {
    sb.isFull = true;
  }

  const nextBoardIndex = smallRow * 3 + smallCol;
  const nextBoard = game.smallBoards[nextBoardIndex];

  if (nextBoard.winner || nextBoard.isFull) {
    game.activeBoard = null;
  } else {
    game.activeBoard = nextBoardIndex;
  }

  game.currentPlayer = game.currentPlayer === 'X' ? 'O' : 'X';

  if (!game.winner && game.moveCount >= 81) {
    game.winner = 'draw';
  }

  return { success: true };
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('createRoom', (callback) => {
    const roomId = uuidv4().substring(0, 6).toUpperCase();
    rooms[roomId] = createGameState();
    rooms[roomId].roomId = roomId;
    socket.join(roomId);
    rooms[roomId].players.push({ id: socket.id, symbol: 'X' });
    socket.emit('roomJoined', { roomId, symbol: 'X', isHost: true });
    callback({ roomId });
  });

  socket.on('joinRoom', (roomId, callback) => {
    const room = rooms[roomId];
    if (!room) {
      callback({ error: 'Room not found. Check the code and try again.' });
      return;
    }
    if (room.players.length >= 2) {
      callback({ error: 'Room is full.' });
      return;
    }
    socket.join(roomId);
    room.players.push({ id: socket.id, symbol: 'O' });
    socket.emit('roomJoined', { roomId, symbol: 'O', isHost: false });
    socket.to(roomId).emit('opponentJoined');
    io.to(roomId).emit('gameState', getPublicState(room));
    callback({ success: true });
  });

  socket.on('makeMove', (data) => {
    const room = rooms[data.roomId];
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;
    if (player.symbol !== room.currentPlayer) {
      socket.emit('error', 'It is not your turn.');
      return;
    }

    const result = processMove(room, data.bigRow, data.bigCol, data.smallRow, data.smallCol);
    if (result.error) {
      socket.emit('error', result.error);
      return;
    }

    io.to(data.roomId).emit('gameState', getPublicState(room));
    if (room.winner) {
      io.to(data.roomId).emit('gameOver', { winner: room.winner });
    }
  });

  socket.on('resetGame', (roomId) => {
    const room = rooms[roomId];
    if (!room) return;
    const newState = createGameState();
    newState.roomId = roomId;
    newState.players = room.players;
    newState.players[0].symbol = 'X';
    if (newState.players[1]) newState.players[1].symbol = 'O';
    rooms[roomId] = newState;
    io.to(roomId).emit('gameState', getPublicState(newState));
  });

  socket.on('rematch', (roomId) => {
    const room = rooms[roomId];
    if (!room) return;
    const newState = createGameState();
    newState.roomId = roomId;
    if (room.players.length === 2) {
      newState.players = [
        { id: room.players[1].id, symbol: 'X' },
        { id: room.players[0].id, symbol: 'O' }
      ];
    } else {
      newState.players = room.players;
      if (newState.players[0]) newState.players[0].symbol = 'X';
    }
    rooms[roomId] = newState;
    io.to(roomId).emit('gameState', getPublicState(newState));
  });

  socket.on('disconnect', () => {
    for (const roomId in rooms) {
      const room = rooms[roomId];
      const idx = room.players.findIndex(p => p.id === socket.id);
      if (idx !== -1) {
        room.players.splice(idx, 1);
        socket.to(roomId).emit('opponentLeft');
        if (room.players.length === 0) {
          delete rooms[roomId];
        }
        break;
      }
    }
  });
});

function getPublicState(room) {
  return {
    smallBoards: room.smallBoards.map(sb => ({
      board: sb.board,
      winner: sb.winner,
      isFull: sb.isFull
    })),
    bigBoard: room.bigBoard,
    currentPlayer: room.currentPlayer,
    activeBoard: room.activeBoard,
    winner: room.winner,
    moveCount: room.moveCount,
    players: room.players.map(p => ({ symbol: p.symbol })),
    roomId: room.roomId
  };
}

const PORT = process.env.PORT || 3000;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});