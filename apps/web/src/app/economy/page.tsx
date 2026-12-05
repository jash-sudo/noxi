import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { prisma } from '@blockstead/database';
import { authOptions } from '@/lib/auth';
import { Panel } from '@blockstead/ui';
import { DailyReward } from '@/components/forms';
export const dynamic = 'force-dynamic';
export default async function Economy() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect('/login');
  const [user, transactions, purchases] = await Promise.all([
    prisma.user.findUnique({ where: { id: s.user.id }, select: { coins: true } }),
    prisma.transaction.findMany({
      where: { userId: s.user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.purchase.findMany({
      where: { userId: s.user.id },
      include: { item: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);
  return (
    <div className="stack">
      <Panel title="Your wallet">
        <h2>◉ {user?.coins ?? 0} coins</h2>
        <p>Daily coins are available once every 24 hours.</p>
        <DailyReward />
      </Panel>
      <div className="columns">
        <Panel title="Transactions">
          {transactions.length ? (
            <ul className="list">
              {transactions.map((t) => (
                <li key={t.id}>
                  {t.description}
                  <span className="muted"> · {t.createdAt.toLocaleString()}</span>
                  <b style={{ float: 'right', color: t.amount > 0 ? '#27844d' : '#a34747' }}>
                    {t.amount > 0 ? '+' : ''}
                    {t.amount}
                  </b>
                </li>
              ))}
            </ul>
          ) : (
            <p>No activity yet.</p>
          )}
        </Panel>
        <Panel title="Purchase history">
          {purchases.length ? (
            <ul className="list">
              {purchases.map((p) => (
                <li key={p.id}>
                  {p.item.name}
                  <span className="muted"> · {p.createdAt.toLocaleDateString()}</span>
                  <b style={{ float: 'right' }}>−{p.price}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p>No purchases yet.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
