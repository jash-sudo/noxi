'use client';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    try {
      if (mode === 'register') {
        const response = await fetch('/api/register', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ username: form.get('username'), email, password }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        const result = await signIn('credentials', { email, password, redirect: false });
        if (result?.error) throw new Error('Account created. Please log in.');
        router.push('/profile');
        router.refresh();
      } else {
        const result = await signIn('credentials', { email, password, redirect: false });
        if (result?.error) throw new Error('Email or password did not match.');
        router.push('/');
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {mode === 'register' && (
        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            minLength={3}
            maxLength={24}
            pattern="[A-Za-z0-9_]+"
            required
            autoComplete="username"
          />
        </div>
      )}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          minLength={mode === 'register' ? 10 : 1}
          required
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
        />
        {mode === 'register' && <small className="muted">Use at least 10 characters.</small>}
      </div>
      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
      <button className="button" disabled={busy}>
        {busy ? 'Working…' : mode === 'register' ? 'Create your account' : 'Log in'}
      </button>
    </form>
  );
}

export function ApiForm({
  endpoint,
  fields,
  button = 'Save',
  method = 'POST',
  fixed = {},
}: {
  endpoint: string;
  fields: {
    name: string;
    label: string;
    type?: string;
    required?: boolean;
    options?: Array<string | { value: string; label: string }>;
    defaultValue?: string;
  }[];
  button?: string;
  method?: string;
  fixed?: Record<string, string>;
}) {
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    const form = new FormData(e.currentTarget);
    const payload: Record<string, string> = { ...fixed };
    for (const f of fields) payload[f.name] = String(form.get(f.name) ?? '');
    try {
      const res = await fetch(endpoint, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNotice(data.amount ? `Collected ${data.amount} coins!` : 'Saved successfully.');
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {fields.map((f) => (
        <div className="field" key={f.name}>
          <label htmlFor={f.name}>{f.label}</label>
          {f.type === 'textarea' ? (
            <textarea id={f.name} name={f.name} required={f.required ?? true} />
          ) : f.type === 'select' ? (
            <select
              id={f.name}
              name={f.name}
              required={f.required ?? true}
              defaultValue={f.defaultValue ?? ''}
            >
              {(f.options ?? []).map((option) =>
                typeof option === 'string' ? (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ) : (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ),
              )}
            </select>
          ) : (
            <input
              id={f.name}
              name={f.name}
              type={f.type ?? 'text'}
              defaultValue={f.defaultValue}
              required={f.required ?? true}
            />
          )}
        </div>
      ))}
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <button className="button" disabled={busy}>
        {busy ? 'Saving…' : button}
      </button>
    </form>
  );
}

export function GameActions({ slug }: { slug: string }) {
  const [notice, setNotice] = useState('');
  async function run(action: 'like' | 'favorite') {
    const response = await fetch(`/api/games/${slug}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const data = await response.json();
    setNotice(
      response.ok ? (data.active ? 'Added!' : 'Removed.') : (data.error ?? 'Please sign in.'),
    );
  }
  return (
    <div className="inline">
      <button className="button small" onClick={() => run('like')}>
        👍 Like
      </button>
      <button className="button secondary small" onClick={() => run('favorite')}>
        ☆ Favorite
      </button>
      {notice && <small>{notice}</small>}
    </div>
  );
}

export function DailyReward() {
  const [notice, setNotice] = useState('');
  async function claim() {
    const r = await fetch('/api/daily-reward', { method: 'POST' });
    const d = await r.json();
    setNotice(r.ok ? `+${d.amount} coins added!` : d.error);
  }
  return (
    <div className="inline">
      <button className="button small" onClick={claim}>
        Collect daily coins
      </button>
      {notice && <small>{notice}</small>}
    </div>
  );
}

export function FollowButton({
  username,
  initialFollowing = false,
}: {
  username: string;
  initialFollowing?: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [notice, setNotice] = useState('');
  async function toggle() {
    const response = await fetch('/api/follow', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username }),
    });
    const data = await response.json();
    if (response.ok) {
      setFollowing(data.following);
      setNotice(data.following ? 'Following' : 'Follow removed');
    } else setNotice(data.error ?? 'Sign in to follow');
  }
  return (
    <div className="inline">
      <button className="button small secondary" onClick={toggle}>
        {following ? 'Following ✓' : '＋ Follow'}
      </button>
      {notice && <small>{notice}</small>}
    </div>
  );
}
