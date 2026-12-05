import Link from 'next/link';
import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
import { ApiForm } from '@/components/forms';
export const dynamic = 'force-dynamic';
export default async function Groups() {
  const groups = await prisma.group.findMany({
    include: { _count: { select: { members: true, wall: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return (
    <div className="columns">
      <Panel title="Community groups">
        <p>Find a crew for your next build or game night.</p>
        {groups.length ? (
          <ul className="list">
            {groups.map((g) => (
              <li key={g.id}>
                <Link href={`/groups/${g.id}`}>
                  <b>{g.name}</b>
                </Link>
                <p>{g.description}</p>
                <span className="muted">
                  {g._count.members} members · {g._count.wall} wall posts
                </span>
                <div>
                  <Link href={`/groups/${g.id}`}>Open group wall →</Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p>No groups yet. Start the first one.</p>
        )}
      </Panel>
      <Panel title="Create a group">
        <ApiForm
          endpoint="/api/groups"
          fields={[
            { name: 'name', label: 'Group name' },
            { name: 'description', label: 'Description', type: 'textarea' },
          ]}
          button="Create group"
        />
      </Panel>
    </div>
  );
}
