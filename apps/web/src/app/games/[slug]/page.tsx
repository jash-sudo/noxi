import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
import { GameActions, ApiForm } from '@/components/forms';
import { Playground } from '@/components/playground';
export const dynamic = 'force-dynamic';
export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const game = await prisma.game.findUnique({
    where: { slug },
    include: {
      creator: { select: { id: true, username: true, createdAt: true } },
      comments: {
        include: { user: { select: { username: true } } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      },
      _count: { select: { likes: true, favorites: true } },
    },
  });
  if (!game || !game.published) notFound();
  await prisma.game.update({ where: { id: game.id }, data: { visits: { increment: 1 } } });
  return (
    <>
      <Panel title={game.title}>
        <div className="columns">
          <div>
            <div
              className="game-art"
              style={{
                height: 270,
                fontSize: 34,
                backgroundImage: game.thumbnailUrl ? `url("${game.thumbnailUrl}")` : undefined,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              <span>{game.title}</span>
            </div>
            <div className="inline" style={{ margin: '12px 0' }}>
              <GameActions slug={game.slug} />
              <span className="muted">
                {game.visits + 1} visits · {game._count.likes} likes · {game._count.favorites}{' '}
                favorites
              </span>
            </div>
            <p>{game.description}</p>
            <Playground title={game.title} />
          </div>
          <div>
            <h3>
              Created by{' '}
              <Link href={`/users/${game.creator.username}`}>{game.creator.username}</Link>
            </h3>
            <p className="muted">
              {game.category} · updated {game.updatedAt.toLocaleDateString()}
            </p>
            <Link href={`/report?gameId=${game.id}`} className="muted">
              Report this game
            </Link>
          </div>
        </div>
      </Panel>
      <div style={{ height: 16 }} />
      <Panel title={`Community comments (${game.comments.length})`}>
        <ApiForm
          endpoint={`/api/games/${game.slug}/comments`}
          fields={[{ name: 'body', label: 'Write a comment', type: 'textarea' }]}
          button="Post comment"
        />
        <ul className="list" style={{ marginTop: 14 }}>
          {game.comments.map((c) => (
            <li key={c.id}>
              <b>{c.user.username}</b>
              <small className="muted"> · {c.createdAt.toLocaleString()}</small>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
