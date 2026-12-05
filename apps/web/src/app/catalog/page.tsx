import Link from 'next/link';
import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
import { ItemCard } from '@/components/item-card';
import { PublishItemForm } from '@/components/publish-item-form';
export const dynamic = 'force-dynamic';
export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const items = await prisma.item.findMany({
    where: {
      available: true,
      ...(params.category && params.category !== 'All' ? { category: params.category } : {}),
      ...(params.q ? { name: { contains: params.q.slice(0, 80), mode: 'insensitive' } } : {}),
    },
    include: { creator: { select: { username: true } }, asset: { select: { url: true } } },
    orderBy: { createdAt: 'desc' },
    take: 80,
  });
  const cats = ['All', 'Hat', 'Shirt', 'Pants', 'Face', 'Gear'];
  return (
    <div className="columns">
      <div className="stack">
        <Panel title="Community catalog">
          <p>Find a new look. Items are made by members and purchased with coins.</p>
          <form action="/catalog" className="toolbar">
            <input name="q" defaultValue={params.q} placeholder="Search items…" />
            <button className="button small">Search</button>
          </form>
          <div className="inline" style={{ margin: '12px 0' }}>
            {cats.map((c) => (
              <Link
                className="chip"
                key={c}
                href={c === 'All' ? '/catalog' : `/catalog?category=${c}`}
              >
                {c}
              </Link>
            ))}
          </div>
          {items.length ? (
            <div className="game-grid">
              {items.map((i) => (
                <div key={i.id}>
                  <ItemCard item={{ ...i, description: i.description }} />
                  <Link className="muted" href={`/users/${i.creator.username}/catalog`}>
                    More by {i.creator.username}
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="notice">No items match your search yet.</div>
          )}
        </Panel>
      </div>
      <Panel title="Create an item">
        <p>Share an original catalog creation and choose a coin price.</p>
        <PublishItemForm />
      </Panel>
    </div>
  );
}
