'use client';
import { useEffect, useState } from 'react';
export function PresenceList({ users }: { users: { id: string; username: string }[] }) {
  const [online, setOnline] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!users.length) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch('/api/presence', { cache: 'no-store' });
        if (!response.ok) return;
        const payload: unknown = await response.json();
        if (
          active &&
          typeof payload === 'object' &&
          payload !== null &&
          'onlineIds' in payload &&
          Array.isArray(payload.onlineIds) &&
          payload.onlineIds.every((id): id is string => typeof id === 'string')
        )
          setOnline(new Set(payload.onlineIds));
      } catch {
        // The next poll retries if this request is interrupted by a network change.
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 20_000);
    return () => {
      active = false;
      window.clearInterval(timer);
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
