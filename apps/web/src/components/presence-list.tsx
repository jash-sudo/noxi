'use client';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
export function PresenceList({ users }: { users: { id: string; username: string }[] }) {
  const [online, setOnline] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!users.length) return;
    const socket = io({ path: '/socket.io', autoConnect: true });
    socket.on('connect', () =>
      socket.emit(
        'presence:check',
        users.map((u) => u.id),
      ),
    );
    socket.on('presence:result', (ids: string[]) => setOnline(new Set(ids)));
    socket.on('presence:online', ({ userId }: { userId: string }) =>
      setOnline((current) => new Set(current).add(userId)),
    );
    socket.on('presence:offline', ({ userId }: { userId: string }) =>
      setOnline((current) => {
        const next = new Set(current);
        next.delete(userId);
        return next;
      }),
    );
    return () => {
      socket.disconnect();
    };
  }, [users]);
  return (
    <ul className="list">
      {users.map((user) => (
        <li key={user.id}>
          {user.username}{' '}
          <span className="muted">{online.has(user.id) ? '● online' : '○ offline'}</span>
        </li>
      ))}
    </ul>
  );
}
