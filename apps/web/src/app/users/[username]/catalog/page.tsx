import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
import { ItemCard } from '@/components/item-card';
export const dynamic = 'force-dynamic';
export default async function CreatorCatalog({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const creator = await prisma.user.findUnique({
    where: { username },
    select: { id: true, username: true },
  });
  if (!creator) notFound();
  const items = await prisma.item.findMany({
    where: { creatorId: creator.id, available: true },
    include: { creator: { select: { username: true } }, asset: { select: { url: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return (
    <Panel title={`${creator.username}'s catalog`}>
      <p>
        <Link href={`/users/${username}`}>Visit profile →</Link>
      </p>
      <div className="game-grid">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
      {!items.length && <p className="muted">No public items yet.</p>}
    </Panel>
  );
}
