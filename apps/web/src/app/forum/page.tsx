import { prisma } from '@blockstead/database';
import { Panel } from '@blockstead/ui';
import { ApiForm } from '@/components/forms';
export const dynamic = 'force-dynamic';
export default async function Forum() {
  const [cats, threads] = await Promise.all([
    prisma.forumCategory.findMany({
      include: { _count: { select: { threads: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.forumThread.findMany({
      include: {
        author: { select: { username: true } },
        category: true,
        _count: { select: { replies: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);
  return (
    <div className="columns">
      <div className="stack">
        <Panel title="Forum categories">
          {cats.length ? (
            cats.map((c) => (
              <p key={c.id}>
                <b>{c.name}</b> · {c.description}{' '}
                <span className="muted">({c._count.threads} threads)</span>
              </p>
            ))
          ) : (
            <p>Categories are created when the first thread is posted.</p>
          )}
        </Panel>
        <Panel title="Recent discussions">
          {threads.length ? (
            <ul className="list">
              {threads.map((t) => (
                <li key={t.id}>
                  <b>{t.title}</b>
                  <p>{t.body.slice(0, 180)}</p>
                  <small className="muted">
                    {t.category.name} · {t.author.username} · {t._count.replies} replies ·{' '}
                    {t.createdAt.toLocaleDateString()}
                  </small>
                  <ApiForm
                    endpoint={`/api/forum/${t.id}/replies`}
                    fields={[{ name: 'body', label: 'Reply', type: 'textarea' }]}
                    button="Reply"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p>Start the first conversation.</p>
          )}
        </Panel>
      </div>
      <Panel title="Start a thread">
        <ApiForm
          endpoint="/api/forum"
          fields={[
            { name: 'category', label: 'Category' },
            { name: 'title', label: 'Thread title' },
            { name: 'body', label: 'Message', type: 'textarea' },
          ]}
        />
      </Panel>
    </div>
  );
}
