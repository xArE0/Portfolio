import { useEffect, useMemo, useRef, useState } from 'react';
import { createStage, type Stage, type View } from '../stage';
import { choose } from './bot';
import { GOAT, legalMoves, nameOf, newGame, play, resultOf, TIGER, TO_WIN, trapped, type Game, type Move, type Side } from './rules';
import { BAGCHAL_FRAG } from './shader';

/** Which side the player has, or both for two people on one screen. */
type Mode = Side | 'both';

const MODES: { mode: Mode; label: string }[] = [
  { mode: GOAT, label: 'Goats' },
  { mode: TIGER, label: 'Tigers' },
  { mode: 'both', label: '2 players' },
];
const WALK = 0.26;

const layout = (view: View) => {
  const tall = view.aspect < 0.95;
  return {
    gap: tall ? Math.min(0.121, view.half * 0.345) : 0.119,
    y: view.zoom * (tall ? 0.475 : 0.49),
  };
};

/** What the scene is told: the game as it stands, and the move that led here. */
interface Drawn {
  game: Game;
  last: Move | null;
  picked: number;
  targets: Move[];
}

function wordsFor(game: Game, mode: Mode, thinking: boolean) {
  const result = resultOf(game);
  if (result) {
    if (!result.winner) return 'A draw. A hundred moves and nobody caught.';
    const side = result.winner === TIGER ? 'Tigers' : 'Goats';
    const how = result.why === 'taken' ? `${TO_WIN} goats caught.` : result.winner === GOAT ? 'Every tiger is trapped.' : 'The goats have no move left.';
    return `${mode === 'both' ? `${side} win.` : result.winner === mode ? 'You win.' : `${side} win this one.`} ${how}`;
  }
  if (thinking) return game.turn === TIGER ? 'The tigers are thinking…' : 'The goats are thinking…';
  if (game.turn === TIGER) return 'Tigers: pick one, then where it goes.';
  return game.hand ? 'Goats: put one on any free point.' : 'Goats: pick one, then where it goes.';
}

/** A playable board of Nepal's own game, by its standard rules. */
export function Bagchal() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const points = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [mode, setMode] = useState<Mode>(GOAT);
  const [game, setGame] = useState(newGame);
  const [last, setLast] = useState<Move | null>(null);
  const [picked, setPicked] = useState(-1);
  const [cursor, setCursor] = useState(12);
  const [failed, setFailed] = useState(false);
  const walked = useRef(1);
  const drawn = useRef<Drawn>({ game, last, picked, targets: [] });

  const over = useMemo(() => resultOf(game), [game]);
  const mine = !over && (mode === 'both' || game.turn === mode);
  const moves = useMemo(() => (mine ? legalMoves(game) : []), [game, mine]);
  const placing = game.turn === GOAT && game.hand > 0;
  const targets = useMemo(() => (picked >= 0 ? moves.filter(m => m.from === picked) : []), [moves, picked]);

  const go = (move: Move) => {
    walked.current = 0;
    setGame(g => play(g, move));
    setLast(move);
    setPicked(-1);
  };

  const press = (p: number) => {
    setCursor(p);
    if (!mine) return;
    if (placing) {
      const move = moves.find(m => m.to === p);
      if (move) go(move);
      return;
    }
    const move = targets.find(m => m.to === p);
    if (move) go(move);
    else setPicked(game.board[p] === game.turn && p !== picked ? p : -1);
  };

  const restart = (next: Mode) => {
    setMode(next);
    setGame(newGame());
    setLast(null);
    setPicked(-1);
    walked.current = 1;
  };

  // the other side answers after a breath
  useEffect(() => {
    if (over || mine) return;
    const timer = setTimeout(() => go(choose(game)), 620);
    return () => clearTimeout(timer);
  }, [game, mine, over]);

  useEffect(() => {
    drawn.current = { game, last, picked, targets };
    stage.current?.redraw();
  }, [game, last, picked, targets]);

  useEffect(() => {
    if (!canvas.current) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let made: Stage | null = null;
    try {
      made = createStage(canvas.current, {
        frag: BAGCHAL_FRAG,
        still: calm,
        zoom: aspect => (aspect < 0.75 ? 1.2 : aspect < 1.1 ? 1.1 : 1),
        move: dt => {
          walked.current = calm ? 1 : Math.min(1, walked.current + dt / WALK);
          return walked.current < 1;
        },
        set: (gl, u, view) => {
          const { game: g, last: from, picked: up, targets: free } = drawn.current;
          const { gap, y } = layout(view);
          const t = walked.current, ease = t * t * (3 - 2 * t);
          const pieces = new Float32Array(100);
          g.board.forEach((side, p) => {
            let px = p % 5, py = Math.floor(p / 5), size = up === p ? 1.12 : 1;
            if (from && p === from.to && t < 1) {
              if (from.from < 0) size = 0.4 + 0.6 * ease;
              else {
                px += ((from.from % 5) - px) * (1 - ease);
                py += (Math.floor(from.from / 5) - py) * (1 - ease);
                size = 1 + 0.35 * Math.sin(Math.PI * t) * (from.over >= 0 ? 1 : 0.3);
              }
            }
            pieces.set([px, py, side, size], p * 4);
          });
          // a caught goat shrinks away
          if (from && from.over >= 0 && t < 1) pieces.set([from.over % 5, Math.floor(from.over / 5), GOAT, 1 - ease], from.over * 4);
          const marks = new Float32Array(25);
          if (from) marks[from.to] = 4;
          if (up >= 0) marks[up] = 3;
          for (const m of free) marks[m.to] = m.over >= 0 ? 2 : 1;
          gl.uniform4fv(u.uPiece, pieces);
          gl.uniform1fv(u.uMark, marks);
          gl.uniform1f(u.uStep, 4.8);
          gl.uniform1f(u.uGap, gap);
          gl.uniform2f(u.uMiddle, 0, y);
          gl.uniform1f(u.uHz, view.zoom * (view.aspect < 0.95 ? 0.72 : 0.68));
          gl.uniform2f(u.uHead, 0, -9);
        },
        after: view => {
          const { gap, y } = layout(view), px = view.height / view.zoom;
          const style = points.current?.style;
          style?.setProperty('--gap', `${(gap * px).toFixed(2)}px`);
          style?.setProperty('top', `${(view.height - y * px).toFixed(1)}px`);
        },
      });
    } catch (error) {
      console.error(error);
    }
    stage.current = made;
    if (!made) queueMicrotask(() => setFailed(true));
    return () => {
      made?.destroy();
      stage.current = null;
    };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const x = Math.min(4, Math.max(0, (cursor % 5) + step[0])), y = Math.min(4, Math.max(0, Math.floor(cursor / 5) + step[1]));
    const next = y * 5 + x;
    setCursor(next);
    points.current?.querySelector<HTMLButtonElement>(`[data-point="${next}"]`)?.focus();
  };

  const say = (p: number) => {
    const piece = game.board[p] === TIGER ? 'tiger' : game.board[p] === GOAT ? 'goat' : 'empty';
    const target = targets.find(m => m.to === p);
    return `${nameOf(p)}, ${piece}${p === picked ? ', picked up' : target ? (target.over >= 0 ? ', catch a goat' : ', can move here') : ''}`;
  };

  if (failed) return <p className="screen-note">The board needs WebGL 2, which this browser doesn’t offer.</p>;
  return (
    <div className="bagchal">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="bagchal-top">
        <p role="status">{wordsFor(game, mode, !over && !mine)}</p>
        <p className="bagchal-count">
          <span>To place <b>{game.hand}</b></span>
          <span>Caught <b>{game.taken}/{TO_WIN}</b></span>
          <span>Trapped <b>{trapped(game.board)}/4</b></span>
        </p>
      </div>
      <div ref={points} className="bagchal-points" role="group" aria-label="Board. Arrow keys move, Enter plays." onKeyDown={onKey}>
        {game.board.map((_, p) => (
          <button
            key={p}
            type="button"
            data-point={p}
            tabIndex={p === cursor ? 0 : -1}
            aria-label={say(p)}
            onClick={() => press(p)}
            style={{ '--x': (p % 5) - 2, '--y': 2 - Math.floor(p / 5) } as React.CSSProperties}
          />
        ))}
      </div>
      <div className="bagchal-bottom">
        <p>Tigers jump over goats to catch them. Goats win by leaving no tiger a move.</p>
        <div role="group" aria-label="Play as">
          {MODES.map(m => (
            <button key={m.label} type="button" className="screen-button" aria-pressed={mode === m.mode} onClick={() => restart(m.mode)}>{m.label}</button>
          ))}
          <button type="button" className={over ? 'screen-button is-main' : 'screen-button'} onClick={() => restart(mode)}>New game</button>
        </div>
      </div>
    </div>
  );
}
