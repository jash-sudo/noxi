import { notFound } from 'next/navigation';
import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
import { ApiForm } from '@/components/forms';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [group, session] = await Promise.all([
    prisma.group.findUnique({
      where: { id },
      include: {
        members: {
          include: { user: { select: { username: true } } },
          orderBy: { joinedAt: 'asc' },
        },
        wall: {
          include: { author: { select: { username: true } } },
          orderBy: { createdAt: 'desc' },
          take: 60,
        },
      },
    }),
    getServerSession(authOptions),
  ]);
  if (!group) notFound();
  const isOwner = group.members.some((m) => m.userId === session?.user?.id && m.role === 'OWNER');
  return (
    <div className="columns">
      <div className="stack">
        <Panel title={group.name}>
          <p>{group.description}</p>
          <p className="muted">{group.members.length} members</p>
          <ApiForm
            endpoint={`/api/groups/${id}`}
            fixed={{ action: 'join' }}
            fields={[]}
            button="Join this group"
          />
        </Panel>
        <Panel title="Group wall">
          <ApiForm
            endpoint={`/api/groups/${id}`}
            fixed={{ action: 'post' }}
            fields={[{ name: 'body', label: 'Write on the wall', type: 'textarea' }]}
            button="Post"
          />
          {group.wall.map((post) => (
            <div key={post.id} className="list">
              <p>{post.body}</p>
              <small className="muted">
                {post.author.username} · {post.createdAt.toLocaleString()}
              </small>
            </div>
          ))}
        </Panel>
      </div>
      <div className="stack">
        <Panel title="Members">
          <ul className="list">
            {group.members.map((m) => (
              <li key={m.userId}>
                {m.user.username} <span className="chip">{m.role}</span>
              </li>
            ))}
          </ul>
        </Panel>
        {isOwner && (
          <Panel title="Manage roles">
            <ApiForm
              endpoint={`/api/groups/${id}`}
              fixed={{ action: 'role' }}
              fields={[
                { name: 'username', label: 'Member username' },
                {
                  name: 'role',
                  label: 'New role',
                  type: 'select',
                  options: ['MEMBER', 'MODERATOR'],
                },
              ]}
            />
          </Panel>
        )}
      </div>
    </div>
  );
}
