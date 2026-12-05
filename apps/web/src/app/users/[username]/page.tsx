import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { FollowButton } from '@/components/forms';
export const dynamic = 'force-dynamic';
export default async function UserProfile({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const session = await getServerSession(authOptions);
  const u = await prisma.user.findUnique({
    where: { username },
    include: {
      games: { where: { published: true }, orderBy: { createdAt: 'desc' } },
      inventory: { include: { item: true }, take: 12 },
      badges: { include: { badge: true } },
      _count: { select: { games: true, inventory: true, followers: true } },
    },
  });
  if (!u || u.bannedAt) notFound();
  const existingFollow =
    session?.user?.id && session.user.id !== u.id
      ? await prisma.follow.findUnique({
          where: { followerId_followingId: { followerId: session.user.id, followingId: u.id } },
          select: { followerId: true },
        })
      : null;
  return (
    <div className="stack">
      <Panel title={`${u.username}'s profile`}>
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
            <small>Joined {u.createdAt.toLocaleDateString()}</small>
            <div className="stat-row">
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
            <Link href={`/users/${username}/catalog`}>Browse this creator’s catalog →</Link>
            {session?.user?.id !== u.id && (
              <FollowButton username={u.username} initialFollowing={Boolean(existingFollow)} />
            )}
          </div>
        </div>
      </Panel>
      <Panel title="Created games">
        {u.games.length ? (
          u.games.map((g) => (
            <p key={g.id}>
              <Link href={`/games/${g.slug}`}>{g.title}</Link> · {g.visits} visits
            </p>
          ))
        ) : (
          <p>No public worlds yet.</p>
        )}
      </Panel>
      <Panel title="Badges">
        {u.badges.length ? (
          u.badges.map(({ badge }) => (
            <span key={badge.id} className="chip">
              {badge.icon} {badge.name}
            </span>
          ))
        ) : (
          <p className="muted">No badges yet.</p>
        )}
      </Panel>
    </div>
  );
}
