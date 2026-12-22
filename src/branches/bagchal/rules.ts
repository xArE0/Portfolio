/**
 * Bagchal, by the standard rules: 4 tigers, 20 goats, goats start.
 * Points are 0 to 24, five to a row from the bottom left, named a1 to e5.
 */

export const TIGER = 1, GOAT = 2;
export type Side = 1 | 2;

export interface Move {
  /** -1 when a goat is placed from the hand. */
  from: number;
  to: number;
  /** The goat jumped over, or -1. */
  over: number;
}

export interface Game {
  board: readonly number[];
  /** Goats still to be placed. */
  hand: number;
  taken: number;
  turn: Side;
  /** Moves in a row without a capture, once every goat is placed. */
  quiet: number;
  /** Positions since then; none may come back. */
  seen: readonly string[];
}

export type Result = { winner: Side | 0; why: 'taken' | 'trapped' | 'quiet' };

export const TO_WIN = 5;
const QUIET_LIMIT = 100;

export const nameOf = (p: number) => 'abcde'[p % 5] + (Math.floor(p / 5) + 1);

/** For every point: where its lines lead, and what lies one step further on. */
export const STEPS: { to: number; beyond: number }[][] = Array.from({ length: 25 }, (_, p) => {
  const x = p % 5, y = Math.floor(p / 5);
  const at = (cx: number, cy: number) => (cx < 0 || cy < 0 || cx > 4 || cy > 4 ? -1 : cy * 5 + cx);
  const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // only every second point has diagonal lines
  if ((x + y) % 2 === 0) ways.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  return ways
    .map(([dx, dy]) => ({ to: at(x + dx, y + dy), beyond: at(x + 2 * dx, y + 2 * dy) }))
    .filter(s => s.to >= 0);
});

const key = (board: readonly number[], turn: Side) => board.join('') + turn;

export function newGame(): Game {
  const board = Array(25).fill(0);
  for (const corner of [0, 4, 20, 24]) board[corner] = TIGER;
  return { board, hand: 20, taken: 0, turn: GOAT, quiet: 0, seen: [] };
}

/** Moves that the lines allow, before the rule against going back to an earlier position. */
export function reachable({ board, hand, turn }: Pick<Game, 'board' | 'hand' | 'turn'>): Move[] {
  const moves: Move[] = [];
  if (turn === GOAT && hand > 0) {
    board.forEach((piece, to) => {
      if (!piece) moves.push({ from: -1, to, over: -1 });
    });
    return moves;
  }
  board.forEach((piece, from) => {
    if (piece !== turn) return;
    for (const { to, beyond } of STEPS[from]) {
      if (!board[to]) moves.push({ from, to, over: -1 });
      else if (turn === TIGER && board[to] === GOAT && beyond >= 0 && !board[beyond]) moves.push({ from, to: beyond, over: to });
    }
  });
  return moves;
}

export function play(game: Game, move: Move): Game {
  const board = [...game.board];
  if (move.from >= 0) board[move.from] = 0;
  if (move.over >= 0) board[move.over] = 0;
  board[move.to] = game.turn;
  const hand = game.hand - (move.from < 0 ? 1 : 0);
  const turn: Side = game.turn === GOAT ? TIGER : GOAT;
  const moving = hand === 0;
  return {
    board,
    hand,
    taken: game.taken + (move.over >= 0 ? 1 : 0),
    turn,
    quiet: moving && game.hand === 0 && move.over < 0 ? game.quiet + 1 : 0,
    // a capture or a placement can't be undone, so nothing before it can come back
    seen: !moving ? [] : move.over >= 0 || move.from < 0 ? [key(board, turn)] : [...game.seen, key(board, turn)],
  };
}

export function legalMoves(game: Game): Move[] {
  const moves = reachable(game);
  if (game.hand > 0 || !game.seen.length) return moves;
  return moves.filter(m => {
    if (m.over >= 0) return true;
    const next = play(game, m);
    return !game.seen.includes(key(next.board, next.turn));
  });
}

export function resultOf(game: Game): Result | null {
  if (game.taken >= TO_WIN) return { winner: TIGER, why: 'taken' };
  if (!legalMoves(game).length) return { winner: game.turn === TIGER ? GOAT : TIGER, why: 'trapped' };
  if (game.quiet >= QUIET_LIMIT) return { winner: 0, why: 'quiet' };
  return null;
}

/** Tigers that can neither step nor jump. */
export const trapped = (board: readonly number[]) =>
  board.filter((piece, p) => piece === TIGER
    && STEPS[p].every(({ to, beyond }) => board[to] && !(board[to] === GOAT && beyond >= 0 && !board[beyond]))).length;
