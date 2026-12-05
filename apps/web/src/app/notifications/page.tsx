import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { prisma } from '@blockstead/database';
import { authOptions } from '@/lib/auth';
import { Panel } from '@blockstead/ui';
export const dynamic = 'force-dynamic';
export default async function Notifications() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect('/login');
  const rows = await prisma.notification.findMany({
    where: { userId: s.user.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  await prisma.notification.updateMany({
    where: { userId: s.user.id, readAt: null },
    data: { readAt: new Date() },
  });
  return (
    <Panel title="Notifications">
      {rows.length ? (
        <ul className="list">
          {rows.map((n) => (
            <li key={n.id}>
              <b>{n.title}</b>
              <p>{n.body}</p>
              <small className="muted">{n.createdAt.toLocaleString()}</small>
              {n.href && (
                <div>
                  <Link href={n.href}>Open →</Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>You are all caught up.</p>
      )}
    </Panel>
  );
}
