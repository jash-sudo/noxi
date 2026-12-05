import Link from 'next/link';
import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
import { DailyReward } from '@/components/forms';
export const dynamic = 'force-dynamic';
export default async function Home() {
  const [featured, popular, recent, users, news] = await Promise.all([
    prisma.game.findMany({
      where: { published: true, featured: true },
      include: { creator: { select: { username: true } } },
      take: 3,
      orderBy: { visits: 'desc' },
    }),
    prisma.game.findMany({
      where: { published: true },
      include: { creator: { select: { username: true } } },
      take: 6,
      orderBy: { visits: 'desc' },
    }),
    prisma.game.findMany({
      where: { published: true },
      include: { creator: { select: { username: true } } },
      take: 3,
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.user.findMany({
      select: { username: true, createdAt: true },
      take: 6,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.siteSetting.findMany({
      where: { key: { startsWith: 'news.' } },
      orderBy: { key: 'desc' },
      take: 4,
    }),
  ]);
  const cards = (games: typeof popular) => (
    <div className="game-grid">
      {games.map((g) => (
        <Link className="game-card" key={g.id} href={`/games/${g.slug}`}>
          <div className="game-art">
            <span>{g.title.slice(0, 22)}</span>
          </div>
          <div className="game-info">
            <h3>{g.title}</h3>
            <p>by {g.creator.username}</p>
            <div className="game-meta">
              <span>{g.category}</span>
              <span>▶ {g.visits.toLocaleString()}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
  return (
    <>
      <section className="welcome">
        <div className="inline" style={{ justifyContent: 'space-between' }}>
          <div>
            <h1>Your next favorite world is waiting.</h1>
            <p>Explore community-built places, meet makers, and create something of your own.</p>
          </div>
          <Link className="button" href="/games/create">
            ＋ Create a game
          </Link>
        </div>
      </section>
      <div className="columns">
        <div className="stack">
          {featured.length > 0 && <Panel title="Featured worlds">{cards(featured)}</Panel>}
          <Panel title="Popular right now">{cards(popular)}</Panel>
          <Panel title="Recently updated">{cards(recent)}</Panel>
        </div>
        <aside className="stack">
          <Panel title="Welcome to Noxi">
            <p>Build, play, and belong in a friendly world of original community creations.</p>
            <div className="inline">
              <Link className="button small" href="/register">
                Join for free
              </Link>
              <Link className="button small secondary" href="/games">
                Browse games
              </Link>
            </div>
          </Panel>
          <Panel title="Daily reward">
            <p>Come back each day to earn coins for the catalog.</p>
            <DailyReward />
          </Panel>
          <Panel title="New neighbors">
            <ul className="list">
              {users.map((u) => (
                <li key={u.username}>
                  <Link href={`/users/${u.username}`}>♟ {u.username}</Link>
                  <small className="muted"> · joined {u.createdAt.toLocaleDateString()}</small>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Community bulletin">
            {news.length ? (
              news.map((n) => (
                <p key={n.key}>
                  <b>{n.key.replace('news.', '')}</b>
                  <br />
                  {n.value}
                </p>
              ))
            ) : (
              <p className="muted">Community spotlights and event notes will appear here.</p>
            )}
          </Panel>
          <Panel title="Your space">
            <ul className="list">
              <li>
                <Link href="/avatar">Avatar editor</Link>
              </li>
              <li>
                <Link href="/inventory">My inventory</Link>
              </li>
              <li>
                <Link href="/friends">Friends and requests</Link>
              </li>
              <li>
                <Link href="/groups">Find a group</Link>
              </li>
              <li>
                <Link href="/admin">Staff desk</Link>
              </li>
            </ul>
          </Panel>
        </aside>
      </div>
    </>
  );
}
