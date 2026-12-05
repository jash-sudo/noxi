import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@blockstead/database';
import { authOptions } from '@/lib/auth';
import { Panel } from '@blockstead/ui';
import { ApiForm, DailyReward } from '@/components/forms';
import { AvatarUpload } from '@/components/avatar-upload';
export const dynamic = 'force-dynamic';
export default async function Profile() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect('/login');
  const u = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      _count: { select: { games: true, inventory: true, followers: true, badges: true } },
      games: { orderBy: { createdAt: 'desc' }, take: 6 },
      badges: { include: { badge: true } },
    },
  });
  if (!u) redirect('/login');
  return (
    <div className="columns">
      <div className="stack">
        <Panel title="Your profile">
          <div className="profile-head">
            <div
              className="avatar"
              style={
                u.avatarUrl
                  ? {
                      backgroundImage: `url("${u.avatarUrl}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }
                  : {}
              }
            >
              {u.avatarUrl ? '' : '♟'}
            </div>
            <div>
              <h1>{u.username}</h1>
              <p>{u.bio || 'This maker has not written a bio yet.'}</p>
              <small className="muted">Member since {u.createdAt.toLocaleDateString()}</small>
              <div className="stat-row">
                <span>
                  <strong>{u.coins}</strong> coins
                </span>
                <span>
                  <strong>{u._count.followers}</strong> followers
                </span>
                <span>
                  <strong>{u._count.inventory}</strong> items
                </span>
                <span>
                  <strong>{u._count.games}</strong> games
                </span>
              </div>
            </div>
          </div>
        </Panel>
        <Panel title="Edit profile">
          <ApiForm
            endpoint="/api/profile"
            method="PATCH"
            fields={[{ name: 'bio', label: 'About you', type: 'textarea', required: false }]}
          />
          <AvatarUpload />
          <Link href="/avatar">Open the character editor →</Link>
        </Panel>
        <Panel title="Created worlds">
          {u.games.length ? (
            <ul className="list">
              {u.games.map((g) => (
                <li key={g.id}>
                  <Link href={`/games/${g.slug}`}>{g.title}</Link>{' '}
                  <span className="muted">· {g.visits} visits</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              You have not published a world yet. <Link href="/games/create">Create one</Link>.
            </p>
          )}
        </Panel>
        <Panel title="Badges">
          {u.badges.length ? (
            u.badges.map(({ badge }) => (
              <span className="chip" key={badge.id} title={badge.description}>
                {badge.icon} {badge.name}
              </span>
            ))
          ) : (
            <span className="muted">No badges yet.</span>
          )}
        </Panel>
      </div>
      <aside className="stack">
        <Panel title="Your wallet">
          <p>
            Balance: <b>◉ {u.coins} coins</b>
          </p>
          <DailyReward />
          <p>
            <Link href="/economy">Transaction history →</Link>
          </p>
        </Panel>
        <Panel title="Quick links">
          <ul className="list">
            <li>
              <Link href="/inventory">Inventory</Link>
            </li>
            <li>
              <Link href="/friends">Friends</Link>
            </li>
            <li>
              <Link href="/messages">Inbox</Link>
            </li>
            <li>
              <Link href="/avatar">Character editor</Link>
            </li>
          </ul>
        </Panel>
      </aside>
    </div>
  );
}
