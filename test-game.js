// End-to-end test of Ultimate Tic-Tac-Toe game logic
// Tests the core game rules

function createEmptySmallBoard() {
  return [['', '', ''], ['', '', ''], ['', '', '']];
}
function createEmptyBigBoard() {
  return Array(3).fill(null).map(() => Array(3).fill(null));
}
function createGameState() {
  const smallBoards = [];
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      smallBoards.push({ board: createEmptySmallBoard(), winner: null, isFull: false });
    }
  }
  return { smallBoards, bigBoard: createEmptyBigBoard(), currentPlayer: 'X', activeBoard: null, moveCount: 0, winner: null, players: [] };
}
function checkSmallBoardWinner(board) {
  const lines = [
    [[0,0],[0,1],[0,2]], [[1,0],[1,1],[1,2]], [[2,0],[2,1],[2,2]],
    [[0,0],[1,0],[2,0]], [[0,1],[1,1],[2,1]], [[0,2],[1,2],[2,2]],
    [[0,0],[1,1],[2,2]], [[0,2],[1,1],[2,0]]
  ];
  for (const line of lines) {
    const [a, b, c] = line;
    if (board[a[0]][a[1]] && board[a[0]][a[1]] === board[b[0]][b[1]] && board[a[0]][a[1]] === board[c[0]][c[1]]) return board[a[0]][a[1]];
  }
  return null;
}
function isSmallBoardFull(board) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (board[r][c] === '') return false;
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
    if (bigBoard[a[0]][a[1]] && bigBoard[a[0]][a[1]] === bigBoard[b[0]][b[1]] && bigBoard[a[0]][a[1]] === bigBoard[c[0]][c[1]]) return bigBoard[a[0]][a[1]];
  }
  return null;
}
function processMove(game, bigRow, bigCol, smallRow, smallCol) {
  if (game.winner) return { error: 'Game is already over.' };
  const smallBoardIndex = bigRow * 3 + bigCol;
  if (game.activeBoard !== null && game.activeBoard !== smallBoardIndex) return { error: 'You must play in the highlighted board.' };
  const sb = game.smallBoards[smallBoardIndex];
  if (sb.winner || sb.isFull) return { error: 'This board is already completed. Play elsewhere.' };
  if (sb.board[smallRow][smallCol] !== '') return { error: 'Cell already taken.' };
  sb.board[smallRow][smallCol] = game.currentPlayer;
  game.moveCount++;
  const sbWinner = checkSmallBoardWinner(sb.board);
  if (sbWinner) {
    sb.winner = sbWinner;
    game.bigBoard[bigRow][bigCol] = sbWinner;
    const bgWinner = checkBigBoardWinner(game.bigBoard);
    if (bgWinner) { game.winner = bgWinner; game.activeBoard = null; return { success: true }; }
  }
  if (!sb.winner && isSmallBoardFull(sb.board)) sb.isFull = true;
  const nextBoardIndex = smallRow * 3 + smallCol;
  const nextBoard = game.smallBoards[nextBoardIndex];
  if (nextBoard.winner || nextBoard.isFull) game.activeBoard = null;
  else game.activeBoard = nextBoardIndex;
  game.currentPlayer = game.currentPlayer === 'X' ? 'O' : 'X';
  if (!game.winner && game.moveCount >= 81) game.winner = 'draw';
  return { success: true };
}

let passed = 0, failed = 0;
function assert(condition, msg) {
  if (condition) { console.log('  ✅ ' + msg); passed++; }
  else { console.log('  ❌ ' + msg); failed++; }
}

// TEST 1: First move - X can play anywhere, sends O to board based on cell
console.log('=== TEST 1: First move ===');
let state = createGameState();
let r = processMove(state, 0, 0, 0, 0);
assert(r.success === true, 'First move succeeds');
assert(state.currentPlayer === 'O', 'Turn switches to O');
assert(state.activeBoard === 0, 'O sent to board 0 (cell 0,0 -> board 0)');

// TEST 2: Must play in sent board
console.log('\n=== TEST 2: Must play in sent board ===');
r = processMove(state, 1, 0, 0, 0); // Try wrong board (board 3)
assert(r.error !== undefined, 'Wrong board rejected');
r = processMove(state, 0, 0, 1, 1); // Correct board (board 0)
assert(r.success === true, 'Correct board accepted');
assert(state.activeBoard === 4, 'X sent to board 4 (cell 1,1 -> board 4)');

// TEST 3: Win a small board
console.log('\n=== TEST 3: Win a small board ===');
state = createGameState();
// Strategy: X wins board 0 by playing (0,0), (0,1), (0,2)
// We need moves that keep sending players back to board 0
// Move 1: X at board 0, cell (0,0) -> sends O to board 0
processMove(state, 0, 0, 0, 0);
// Move 2: O at board 0, cell (1,0) -> sends X to board 3
processMove(state, 0, 0, 1, 0);
// Move 3: X at board 3, cell (0,0) -> sends O to board 0
processMove(state, 1, 0, 0, 0);
// Move 4: O at board 0, cell (2,0) -> sends X to board 6
processMove(state, 0, 0, 2, 0);
// Move 5: X at board 6, cell (0,0) -> sends O to board 0
processMove(state, 2, 0, 0, 0);
// Move 6: O at board 0, cell (1,1) -> sends X to board 4
processMove(state, 0, 0, 1, 1);
// Move 7: X at board 4, cell (0,0) -> sends O to board 0
processMove(state, 1, 1, 0, 0);
// Move 8: O at board 0, cell (2,1) -> sends X to board 7
processMove(state, 0, 0, 2, 1);
// Move 9: X at board 7, cell (0,0) -> sends O to board 0
processMove(state, 2, 1, 0, 0);
// Move 10: O at board 0, cell (1,2) -> sends X to board 5
processMove(state, 0, 0, 1, 2);
// Move 11: X at board 5, cell (0,0) -> sends O to board 0
processMove(state, 1, 2, 0, 0);
// Move 12: O at board 0, cell (2,2) -> sends X to board 8
processMove(state, 0, 0, 2, 2);
// Move 13: X at board 8, cell (0,0) -> sends O to board 0
processMove(state, 2, 2, 0, 0);
// Now O must play in board 0, but cells (0,1) and (0,2) are still empty
// Move 14: O at board 0, cell (0,1) -> sends X to board 1
processMove(state, 0, 0, 0, 1);
// Move 15: X at board 1, cell (0,0) -> sends O to board 0
processMove(state, 0, 1, 0, 0);
// Move 16: O at board 0, cell (1,0) is taken, (2,0) taken, (0,0) taken
// Available in board 0: (0,2) only
// Move 16: O at board 0, cell (0,2) -> O wins board 0? No, O has (0,1) and (0,2) only
// Wait, let's check board 0 state:
// X has: (0,0), O has: (1,0), (2,0), (1,1), (2,1), (1,2), (2,2), (0,1)
// X needs (0,1) and (0,2) for top row. But O took (0,1).
// Let me reconsider - X has (0,0) only in row 0. O has (0,1).
// This approach is too complex. Let me use a simpler approach.

// Simpler: manually set up a state where X can win board 0
state = createGameState();
state.smallBoards[0].board[0][0] = 'X';
state.smallBoards[0].board[0][1] = 'X';
state.currentPlayer = 'X';
state.activeBoard = 0;
r = processMove(state, 0, 0, 0, 2);
assert(r.success === true, 'X wins board 0 with top row');
assert(state.smallBoards[0].winner === 'X', 'Board 0 winner is X');
assert(state.bigBoard[0][0] === 'X', 'Big board [0][0] = X');

// TEST 4: Cannot play in won board
console.log('\n=== TEST 4: Cannot play in won board ===');
state = createGameState();
state.smallBoards[0].winner = 'X';
state.bigBoard[0][0] = 'X';
state.activeBoard = 0; // Try to force playing in board 0
r = processMove(state, 0, 0, 1, 1);
assert(r.error !== undefined, 'Cannot play in won board');

// TEST 5: Sent to won board -> free choice
console.log('\n=== TEST 5: Sent to won board -> free choice ===');
state = createGameState();
state.smallBoards[0].winner = 'X';
state.bigBoard[0][0] = 'X';
state.currentPlayer = 'O';
state.activeBoard = null;
// O plays in board 1, cell (0,0) -> sends X to board 0 (won)
r = processMove(state, 0, 1, 0, 0);
assert(r.success === true, 'O plays in board 1');
assert(state.activeBoard === null, 'X gets free choice (board 0 is won)');

// TEST 6: Win the big board
console.log('\n=== TEST 6: Win the big board ===');
state = createGameState();
// X wins boards 0, 1, 2 (top row of big board)
state.smallBoards[0].winner = 'X'; state.bigBoard[0][0] = 'X';
state.smallBoards[1].winner = 'X'; state.bigBoard[0][1] = 'X';
state.currentPlayer = 'X';
state.activeBoard = 2; // X must play in board 2
// X plays in board 2, cell (0,0) to win
state.smallBoards[2].board[0][0] = 'X';
state.smallBoards[2].board[0][1] = 'X';
r = processMove(state, 0, 2, 0, 2);
assert(r.success === true, 'X wins board 2');
assert(state.smallBoards[2].winner === 'X', 'Board 2 won by X');
assert(state.bigBoard[0][2] === 'X', 'Big board [0][2] = X');
assert(state.winner === 'X', 'X wins the game!');

// TEST 7: Cannot move after game over
console.log('\n=== TEST 7: Cannot move after game over ===');
r = processMove(state, 1, 1, 1, 1);
assert(r.error !== undefined, 'No moves after game over');

// TEST 8: Full board -> isFull
console.log('\n=== TEST 8: Full board without winner -> isFull ===');
state = createGameState();
// Fill board 0 with no winner (tie)
state.smallBoards[0].board = [
  ['X','O','X'],
  ['X','O','O'],
  ['O','X','X']
];
state.currentPlayer = 'X';
state.activeBoard = 0;
// X plays the last empty cell... wait, it's full already
// Let's make one cell empty
state.smallBoards[0].board[2][2] = '';
r = processMove(state, 0, 0, 2, 2);
assert(r.success === true, 'X fills last cell');
assert(state.smallBoards[0].isFull === true, 'Board 0 marked as full');
assert(state.smallBoards[0].winner === null, 'No winner (tie)');

// TEST 9: activeBoard mapping verification
console.log('\n=== TEST 9: activeBoard mapping ===');
state = createGameState();
// X at board (0,0) cell (2,2) -> board 8
processMove(state, 0, 0, 2, 2);
assert(state.activeBoard === 8, 'Cell (2,2) -> board 8');
// O at board (2,2) cell (0,0) -> board 0
processMove(state, 2, 2, 0, 0);
assert(state.activeBoard === 0, 'Cell (0,0) -> board 0');

// TEST 10: Cell already taken
console.log('\n=== TEST 10: Cell already taken ===');
state = createGameState();
processMove(state, 0, 0, 0, 0); // X plays
// O must play in board 0, try same cell
r = processMove(state, 0, 0, 0, 0);
assert(r.error !== undefined, 'Cannot play in taken cell');

console.log('\n=============================');
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log(failed === 0 ? '✅ ALL TESTS PASSED!' : '❌ SOME TESTS FAILED!');