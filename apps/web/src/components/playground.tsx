'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './playground.module.css';

const COLS = 20,
  ROWS = 12,
  CELL = 36,
  STORAGE_KEY = 'blockstead-workshop-v1';
type Tile = 'grass' | 'water' | 'stone' | 'wood' | 'flower';
const palette: Record<Tile, string> = {
  grass: '#7ebd59',
  water: '#59a9cf',
  stone: '#9ba5ae',
  wood: '#b9864d',
  flower: '#f2c75c',
};
function starter(): Tile[] {
  return Array.from({ length: COLS * ROWS }, (_, i) => {
    const x = i % COLS,
      y = Math.floor(i / COLS);
    if ((x === 3 && y > 3 && y < 8) || (x === 4 && y === 3) || (x === 2 && y === 8)) return 'water';
    if ((x === 15 && y === 4) || (x === 16 && y === 4) || (x === 15 && y === 5)) return 'stone';
    if ((x * 7 + y * 11) % 29 === 0) return 'flower';
    return 'grass';
  });
}
export function Playground({ title }: { title: string }) {
  const worldStorageKey = `${STORAGE_KEY}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tiles, setTiles] = useState<Tile[]>(starter);
  const [player, setPlayer] = useState({ x: 10, y: 7 });
  const [selected, setSelected] = useState<Tile>('wood');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(worldStorageKey);
      if (saved) {
        const data = JSON.parse(saved) as { tiles?: unknown; player?: unknown };
        if (
          Array.isArray(data.tiles) &&
          data.tiles.length === COLS * ROWS &&
          data.tiles.every((t): t is Tile => typeof t === 'string' && t in palette)
        )
          setTiles(data.tiles);
        if (
          data.player &&
          typeof data.player === 'object' &&
          'x' in data.player &&
          'y' in data.player
        ) {
          const p = data.player as { x: number; y: number };
          if (
            Number.isInteger(p.x) &&
            Number.isInteger(p.y) &&
            p.x >= 0 &&
            p.x < COLS &&
            p.y >= 0 &&
            p.y < ROWS
          )
            setPlayer(p);
        }
      }
    } catch {
      localStorage.removeItem(worldStorageKey);
    }
    setReady(true);
  }, [worldStorageKey]);
  useEffect(() => {
    if (ready) localStorage.setItem(worldStorageKey, JSON.stringify({ tiles, player }));
  }, [tiles, player, ready, worldStorageKey]);
  const draw = useCallback(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, COLS * CELL, ROWS * CELL);
    tiles.forEach((tile, i) => {
      const x = (i % COLS) * CELL,
        y = Math.floor(i / COLS) * CELL;
      ctx.fillStyle = palette[tile];
      ctx.fillRect(x, y, CELL, CELL);
      ctx.fillStyle = '#ffffff20';
      ctx.fillRect(x + 3, y + 3, CELL - 6, 5);
      if (tile === 'flower') {
        ctx.fillStyle = '#fff6df';
        ctx.beginPath();
        ctx.arc(x + 18, y + 16, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e69a46';
        ctx.beginPath();
        ctx.arc(x + 18, y + 16, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (tile === 'wood') {
        ctx.fillStyle = '#754c2c55';
        ctx.fillRect(x + 8, y + 5, 3, CELL - 10);
        ctx.fillRect(x + 25, y + 8, 2, CELL - 14);
      }
      if (tile === 'water') {
        ctx.strokeStyle = '#d9f5ff70';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 21);
        ctx.lineTo(x + 16, y + 18);
        ctx.lineTo(x + 29, y + 21);
        ctx.stroke();
      }
      ctx.strokeStyle = '#315b3835';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, CELL, CELL);
    });
    const px = player.x * CELL,
      py = player.y * CELL;
    ctx.fillStyle = '#f4bf51';
    ctx.fillRect(px + 8, py + 5, 20, 26);
    ctx.fillStyle = '#80582f';
    ctx.fillRect(px + 8, py + 24, 20, 7);
    ctx.fillStyle = '#26394d';
    ctx.fillRect(px + 13, py + 13, 3, 3);
    ctx.fillRect(px + 21, py + 13, 3, 3);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 7, py + 4, 22, 28);
  }, [tiles, player]);
  useEffect(() => {
    draw();
  }, [draw]);
  function place(event: React.MouseEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) * COLS * CELL) / rect.width);
    const y = Math.floor(((event.clientY - rect.top) * ROWS * CELL) / rect.height);
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
    const index = y * COLS + x;
    if (event.button === 2) {
      setTiles((current) => current.map((tile, i) => (i === index ? 'grass' : tile)));
      return;
    }
    if (x === player.x && y === player.y) return;
    setTiles((current) => current.map((tile, i) => (i === index ? selected : tile)));
  }
  function keydown(event: React.KeyboardEvent<HTMLCanvasElement>) {
    const moves: Record<string, { x: number; y: number }> = {
      ArrowUp: { x: 0, y: -1 },
      w: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      s: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      a: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      d: { x: 1, y: 0 },
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      setPlayer((p) => ({
        x: Math.max(0, Math.min(COLS - 1, p.x + move.x)),
        y: Math.max(0, Math.min(ROWS - 1, p.y + move.y)),
      }));
    }
  }
  function reset() {
    setTiles(starter());
    setPlayer({ x: 10, y: 7 });
    localStorage.removeItem(worldStorageKey);
  }
  return (
    <section aria-label="Playable building world">
      <div className="inline" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <b>{title}</b>
          <small className="muted"> · your local build space</small>
        </div>
        <button className="button small secondary" onClick={reset}>
          Reset world
        </button>
      </div>
      <div className="inline" style={{ marginBottom: 8 }} aria-label="Block palette">
        {(Object.keys(palette) as Tile[]).map((tile) => (
          <button
            key={tile}
            className={`button small ${selected === tile ? '' : 'secondary'}`}
            onClick={() => setSelected(tile)}
            aria-pressed={selected === tile}
            style={selected === tile ? { background: palette[tile], borderColor: '#39566e' } : {}}
          >
            {tile[0].toUpperCase() + tile.slice(1)}
          </button>
        ))}
        <span className="muted" style={{ fontSize: 12 }}>
          Right click a tile to clear it.
        </span>
      </div>
      <canvas
        ref={canvas}
        width={COLS * CELL}
        height={ROWS * CELL}
        className={styles.board}
        tabIndex={0}
        aria-label={`${title} building board. Use arrow keys or WASD to move. Click to build.`}
        onClick={place}
        onContextMenu={(e) => {
          e.preventDefault();
          place(e);
        }}
        onKeyDown={keydown}
      />
      <small className="muted">
        Move with arrow keys or WASD · click to place blocks · progress saves on this device
      </small>
    </section>
  );
}
