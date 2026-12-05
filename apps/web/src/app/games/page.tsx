import Link from 'next/link';
import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
export const dynamic = 'force-dynamic';
export default async function Games({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.slice(0, 100);
  const category = params.category;
  const games = await prisma.game.findMany({
    where: {
      published: true,
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: { creator: { select: { username: true } } },
    orderBy: { visits: 'desc' },
    take: 60,
  });
  const cats = ['All', 'Adventure', 'Building', 'Roleplay', 'Puzzle', 'Racing', 'Social'];
  return (
    <Panel title="Explore games">
      <div className="inline" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <div className="inline">
          {cats.map((c) => (
            <Link className="chip" key={c} href={c === 'All' ? '/games' : `/games?category=${c}`}>
              {c}
            </Link>
          ))}
        </div>
        <Link className="button small" href="/games/create">
          ＋ Publish a game
        </Link>
      </div>
      {q && (
        <p>
          Search results for <b>{q}</b>
        </p>
      )}
      {games.length ? (
        <div className="game-grid">
          {games.map((g) => (
            <Link className="game-card" key={g.id} href={`/games/${g.slug}`}>
              <div className="game-art">
                <span>{g.title.slice(0, 22)}</span>
              </div>
              <div className="game-info">
                <h3>{g.title}</h3>
                <p>{g.description.slice(0, 82)}</p>
                <div className="game-meta">
                  <span>
                    {g.category} · {g.creator.username}
                  </span>
                  <span>▶ {g.visits.toLocaleString()}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted">No games found yet. Be the first to publish one.</p>
      )}
    </Panel>
  );
}
