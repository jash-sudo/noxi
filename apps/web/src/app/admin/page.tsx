import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { prisma } from '@blockstead/database';
import { authOptions } from '@/lib/auth';
import { Panel } from '@blockstead/ui';
import { ApiForm } from '@/components/forms';
export const dynamic = 'force-dynamic';
export default async function Admin() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect('/login');
  const me = await prisma.user.findUnique({ where: { id: s.user.id }, select: { role: true } });
  if (!me || !['ADMIN', 'MODERATOR'].includes(me.role))
    return (
      <Panel title="Staff desk">
        <p>
          Staff access is required. Configure the private bootstrap admin secrets, then run{' '}
          <code>npm run db:seed</code> to create the reserved @noxi account.
        </p>
      </Panel>
    );
  const [users, games, reports, settings] = await Promise.all([
    prisma.user.findMany({
      select: { username: true, role: true, bannedAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.game.findMany({
      select: { id: true, title: true, published: true, creator: { select: { username: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.report.findMany({
      include: {
        reporter: { select: { username: true } },
        game: { select: { title: true } },
        item: { select: { name: true } },
        comment: { select: { body: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.siteSetting.findMany({ orderBy: { key: 'asc' } }),
  ]);
  return (
    <div className="stack">
      <Panel title="Moderation dashboard">
        <div className="stat-row">
          <span>
            <b>{users.length}</b> recent users
          </span>
          <span>
            <b>{games.length}</b> recent worlds
          </span>
          <span>
            <b>{reports.filter((r) => r.status === 'OPEN').length}</b> open reports
          </span>
        </div>
      </Panel>
      <div className="columns">
        <Panel title="User moderation">
          {users.map((u) => (
            <div
              key={u.username}
              className="inline"
              style={{
                justifyContent: 'space-between',
                padding: '8px 0',
                borderBottom: '1px solid #e6ebf0',
              }}
            >
              <span>
                {u.username}{' '}
                <small>
                  {u.role} {u.bannedAt ? '· banned' : ''}
                </small>
              </span>
              <ApiForm
                endpoint="/api/admin"
                fixed={{
                  action: u.bannedAt ? 'unban' : 'ban',
                  username: u.username,
                  reason: 'Site moderation',
                }}
                fields={[]}
                button={u.bannedAt ? 'Unban' : 'Ban'}
              />
            </div>
          ))}
        </Panel>
        <Panel title="Reports">
          {reports.length ? (
            reports.map((r) => (
              <div key={r.id} style={{ padding: '9px 0', borderBottom: '1px solid #e6ebf0' }}>
                <b>{r.status} report</b>
                <p>{r.reason}</p>
                <small>
                  {r.reporter.username} · {r.game?.title ?? r.item?.name ?? r.comment?.body}
                </small>
                <ApiForm
                  endpoint="/api/admin"
                  fixed={{ action: 'resolve', reportId: r.id, status: 'RESOLVED' }}
                  fields={[]}
                  button="Resolve"
                />
              </div>
            ))
          ) : (
            <p>No reports to review.</p>
          )}
        </Panel>
      </div>
      <Panel title="Site settings">
        {settings.map((s) => (
          <p key={s.key}>
            <b>{s.key}</b> · {s.value}
          </p>
        ))}
        <ApiForm
          endpoint="/api/admin"
          fixed={{ action: 'setting' }}
          fields={[
            { name: 'key', label: 'Setting key' },
            { name: 'value', label: 'Setting value', type: 'textarea' },
          ]}
          button="Save setting"
        />
      </Panel>
      <Panel title="Recent games">
        <ul className="list">
          {games.map((g) => (
            <li key={g.id}>
              {g.title} · by {g.creator.username}{' '}
              <small>{g.published ? 'Published' : 'Hidden'}</small>
              <ApiForm
                endpoint="/api/admin"
                fields={[]}
                fixed={{ action: 'delete-game', gameId: g.id }}
                button="Delete"
              />
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
