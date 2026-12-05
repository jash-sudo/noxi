import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { prisma } from '@blockstead/database';
import { authOptions } from '@/lib/auth';
import { Panel } from '@blockstead/ui';
import { ApiForm } from '@/components/forms';
import { PresenceList } from '@/components/presence-list';
export const dynamic = 'force-dynamic';
export default async function Friends() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect('/login');
  const rows = await prisma.friendship.findMany({
    where: { OR: [{ requesterId: s.user.id }, { addresseeId: s.user.id }] },
    include: {
      requester: { select: { id: true, username: true } },
      addressee: { select: { id: true, username: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  const accepted = rows
    .filter((r) => r.status === 'ACCEPTED')
    .map((r) => (r.requesterId === s.user.id ? r.addressee : r.requester));
  return (
    <div className="columns">
      <div className="stack">
        <Panel title="Friends online">
          <PresenceList users={accepted} />
        </Panel>
        <Panel title="Friend requests">
          {rows.filter((r) => r.status === 'PENDING').length ? (
            rows
              .filter((r) => r.status === 'PENDING')
              .map((r) => {
                const theirs = r.requesterId === s.user.id ? r.addressee : r.requester;
                const incoming = r.addresseeId === s.user.id;
                return (
                  <div key={r.id} className="list">
                    <b>{theirs.username}</b> · {incoming ? 'Incoming request' : 'Request sent'}
                    <div className="inline" style={{ marginTop: 6 }}>
                      {incoming && (
                        <ApiForm
                          endpoint="/api/friends"
                          fixed={{ username: theirs.username, action: 'accept' }}
                          fields={[]}
                          button="Accept"
                        />
                      )}
                      <ApiForm
                        endpoint="/api/friends"
                        fixed={{ username: theirs.username, action: 'remove' }}
                        fields={[]}
                        button="Decline"
                      />
                    </div>
                  </div>
                );
              })
          ) : (
            <p>No pending requests.</p>
          )}
        </Panel>
      </div>
      <div className="stack">
        <Panel title="Your friends">
          {accepted.length ? (
            accepted.map((f) => (
              <div
                key={f.id}
                className="inline"
                style={{ justifyContent: 'space-between', padding: '8px 0' }}
              >
                <b>{f.username}</b>
                <ApiForm
                  endpoint="/api/friends"
                  fixed={{ username: f.username, action: 'remove' }}
                  fields={[]}
                  button="Remove"
                />
              </div>
            ))
          ) : (
            <p>No friends yet.</p>
          )}
        </Panel>
        <Panel title="Find a friend">
          <ApiForm
            endpoint="/api/friends"
            fixed={{ action: 'request' }}
            fields={[{ name: 'username', label: 'Username' }]}
            button="Send request"
          />
        </Panel>
      </div>
    </div>
  );
}
