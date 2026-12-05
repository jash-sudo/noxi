import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { prisma } from '@blockstead/database';
import { authOptions } from '@/lib/auth';
import { Panel } from '@blockstead/ui';
import { ApiForm } from '@/components/forms';
export const dynamic = 'force-dynamic';
export default async function Messages() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect('/login');
  const messages = await prisma.message.findMany({
    where: { OR: [{ senderId: s.user.id }, { recipientId: s.user.id }] },
    include: { sender: { select: { username: true } }, recipient: { select: { username: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  await prisma.message.updateMany({
    where: { recipientId: s.user.id, readAt: null },
    data: { readAt: new Date() },
  });
  return (
    <div className="columns">
      <Panel title="Inbox">
        {messages.length ? (
          <ul className="list">
            {messages.map((m) => (
              <li key={m.id}>
                <b>
                  {m.senderId === s.user.id ? 'To' : 'From'}{' '}
                  {m.senderId === s.user.id ? m.recipient.username : m.sender.username}
                </b>
                <small className="muted"> · {m.createdAt.toLocaleString()}</small>
                <p>{m.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>Your inbox is quiet. Say hello to a friend.</p>
        )}
      </Panel>
      <Panel title="Send a message">
        <ApiForm
          endpoint="/api/messages"
          fields={[
            { name: 'username', label: 'Send to' },
            { name: 'body', label: 'Message', type: 'textarea' },
          ]}
        />
      </Panel>
    </div>
  );
}
