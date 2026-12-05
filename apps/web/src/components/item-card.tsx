'use client';
import { useState } from 'react';
export function ItemCard({
  item,
}: {
  item: {
    id: string;
    name: string;
    description: string;
    category: string;
    price: number;
    creator: { username: string };
    asset?: { url: string } | null;
  };
}) {
  const [status, setStatus] = useState('');
  async function buy() {
    const r = await fetch(`/api/catalog/${item.id}/purchase`, { method: 'POST' });
    const d = await r.json();
    setStatus(r.ok ? 'Added to your inventory.' : d.error);
  }
  return (
    <article className="game-card">
      <div
        className="game-art"
        style={
          item.asset?.url
            ? {
                backgroundImage: `url("${item.asset.url}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {}
        }
      >
        <span>◇ {item.category}</span>
      </div>
      <div className="game-info">
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <div className="game-meta">
          <span>by {item.creator.username}</span>
          <b>◉ {item.price}</b>
        </div>
        <div className="inline" style={{ marginTop: 9 }}>
          <button className="button small" onClick={buy}>
            Purchase
          </button>
          <small>{status}</small>
        </div>
      </div>
    </article>
  );
}
