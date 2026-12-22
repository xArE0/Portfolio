import { GOAT, legalMoves, reachable, STEPS, TIGER, TO_WIN, type Game, type Move, type Side } from './rules';

/** A small opponent: it looks a few moves ahead and weighs up what it sees. */

const WIN = 10000;

interface Node {
  board: number[];
  hand: number;
  taken: number;
  turn: Side;
}

/** Good for the tigers when high. */
function weigh({ board, taken, hand }: Node) {
  let stuck = 0, free = 0, threats = 0, edge = 0;
  for (let p = 0; p < 25; p++) {
    if (board[p] === GOAT) {
      const x = p % 5, y = (p - x) / 5;
      if (x === 0 || x === 4 || y === 0 || y === 4) edge++;
    }
    if (board[p] !== TIGER) continue;
    let ways = 0;
    for (const { to, beyond } of STEPS[p]) {
      if (!board[to]) ways++;
      else if (board[to] === GOAT && beyond >= 0 && !board[beyond]) {
        ways++;
        threats++;
      }
    }
    if (!ways) stuck++;
    free += ways;
  }
  return taken * 320 + threats * 45 + free * 5 - stuck * 90 - edge * (hand > 6 ? 7 : 2);
}

/** Best score for the side to move, looking `depth` moves on. */
function search(node: Node, depth: number, low: number, high: number, spent: { left: number }): number {
  const sign = node.turn === TIGER ? 1 : -1;
  if (node.taken >= TO_WIN) return sign * (WIN + depth);
  const moves = reachable(node);
  if (!moves.length) return -(WIN + depth);
  if (!depth || spent.left-- < 0) return sign * weigh(node);
  moves.sort((a, b) => b.over - a.over);
  let best = -Infinity;
  for (const move of moves) {
    const score = -search(after(node, move), depth - 1, -high, -low, spent);
    if (score > best) best = score;
    if (best > low) low = best;
    if (low >= high) break;
  }
  return best;
}

function after(node: Node, { from, to, over }: Move): Node {
  const board = node.board.slice();
  if (from >= 0) board[from] = 0;
  if (over >= 0) board[over] = 0;
  board[to] = node.turn;
  return {
    board,
    hand: node.hand - (from < 0 ? 1 : 0),
    taken: node.taken + (over >= 0 ? 1 : 0),
    turn: node.turn === TIGER ? GOAT : TIGER,
  };
}

/** The move to answer with. Close calls are settled by chance, so no two games are the same. */
export function choose(game: Game, random: () => number = Math.random): Move {
  const node: Node = { board: [...game.board], hand: game.hand, taken: game.taken, turn: game.turn };
  const depth = game.hand > 0 ? 3 : 4;
  let best: Move | null = null, top = -Infinity;
  for (const move of legalMoves(game)) {
    // a limit on the work, so a slow phone never freezes
    const score = -search(after(node, move), depth - 1, -Infinity, Infinity, { left: 2600 }) + random() * 14;
    if (score > top) {
      top = score;
      best = move;
    }
  }
  return best!;
}
