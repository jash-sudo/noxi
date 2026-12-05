import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { prisma } from '@blockstead/database';
import { authOptions } from '@/lib/auth';
import { Panel } from '@blockstead/ui';
import { ApiForm } from '@/components/forms';
export const dynamic = 'force-dynamic';
export default async function Avatar() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect('/login');
  const [u, items] = await Promise.all([
    prisma.user.findUnique({ where: { id: s.user.id }, select: { avatarConfig: true } }),
    prisma.inventoryItem.findMany({
      where: { userId: s.user.id },
      include: { item: { select: { id: true, name: true, category: true } } },
    }),
  ]);
  const c = (u?.avatarConfig ?? {}) as Record<string, string>;
  const options = (category: string) => [
    { value: '', label: 'None' },
    ...items
      .filter((i) => i.item.category === category)
      .map((i) => ({ value: i.item.id, label: i.item.name })),
  ];
  return (
    <Panel title="Character editor">
      <div className="columns">
        <div>
          <h3>Preview</h3>
          <div
            style={{
              width: 200,
              height: 280,
              background: 'linear-gradient(#c8e8fb,#eff6fb)',
              border: '1px solid #c1d3e0',
              borderRadius: 8,
              display: 'grid',
              placeItems: 'center',
              fontSize: 100,
              color: c.bodyColor ?? '#e6aa72',
              position: 'relative',
            }}
          >
            <span>♟</span>
            <small style={{ position: 'absolute', bottom: 12, fontSize: 13, color: '#315a79' }}>
              Preview renderer
            </small>
          </div>
        </div>
        <div>
          <p>Mix your look from your owned catalog items. Changes save to your profile.</p>
          <ApiForm
            endpoint="/api/profile"
            method="PATCH"
            fields={[
              {
                name: 'shirt',
                label: 'Shirt slot',
                type: 'select',
                required: false,
                options: options('Shirt'),
                defaultValue: c.shirt,
              },
              {
                name: 'pants',
                label: 'Pants slot',
                type: 'select',
                required: false,
                options: options('Pants'),
                defaultValue: c.pants,
              },
              {
                name: 'hat',
                label: 'Hat slot',
                type: 'select',
                required: false,
                options: options('Hat'),
                defaultValue: c.hat,
              },
              {
                name: 'hat2',
                label: 'Second hat slot',
                type: 'select',
                required: false,
                options: options('Hat'),
                defaultValue: c.hat2,
              },
              {
                name: 'face',
                label: 'Face slot',
                type: 'select',
                required: false,
                options: options('Face'),
                defaultValue: c.face,
              },
              {
                name: 'bodyColor',
                label: 'Body color (hex)',
                required: false,
                defaultValue: c.bodyColor,
              },
            ]}
          />
          <p className="muted">
            Browse items in the <a href="/catalog">catalog</a>; only items in your inventory can be
            equipped.
          </p>
        </div>
      </div>
    </Panel>
  );
}
