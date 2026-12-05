import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@blockstead/database';
import { authOptions } from '@/lib/auth';
import { Panel } from '@blockstead/ui';
export const dynamic = 'force-dynamic';
export default async function Inventory() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect('/login');
  const items = await prisma.inventoryItem.findMany({
    where: { userId: s.user.id },
    include: { item: { include: { asset: true } } },
    orderBy: { acquiredAt: 'desc' },
  });
  return (
    <Panel title="Your inventory">
      {items.length ? (
        <div className="game-grid">
          {items.map(({ id, item, equipped }) => (
            <div className="game-card" key={id}>
              <div className="game-art">
                <span>{item.category}</span>
              </div>
              <div className="game-info">
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <small>
                  {equipped ? 'Equipped' : 'In your collection'} ·{' '}
                  <Link href="/avatar">Edit avatar</Link>
                </small>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <p>Your collection is waiting to grow.</p>
          <Link className="button" href="/catalog">
            Visit the catalog
          </Link>
        </>
      )}
    </Panel>
  );
}
