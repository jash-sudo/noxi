'use client';

import { useEffect } from 'react';

export function PresenceHeartbeat() {
  useEffect(() => {
    const heartbeat = () => {
      if (document.visibilityState !== 'visible') return;
      void fetch('/api/presence', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      }).catch(() => undefined);
    };
    heartbeat();
    const timer = window.setInterval(heartbeat, 30_000);
    document.addEventListener('visibilitychange', heartbeat);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', heartbeat);
    };
  }, []);

  return null;
}
