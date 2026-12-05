'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function AvatarUpload() {
  const [message, setMessage] = useState('');
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = new FormData();
    body.set('file', form.get('file') as Blob);
    body.set('type', 'AVATAR');
    const upload = await fetch('/api/upload', { method: 'POST', body });
    const asset = await upload.json();
    if (!upload.ok) {
      setMessage(asset.error);
      return;
    }
    const saved = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ avatarUrl: new URL(asset.url, window.location.origin).toString() }),
    });
    const result = await saved.json();
    setMessage(saved.ok ? 'Avatar updated.' : result.error);
    if (saved.ok) router.refresh();
  }
  return (
    <form className="inline" onSubmit={submit}>
      <input name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" required />
      <button className="button small">Upload avatar</button>
      {message && <small>{message}</small>}
    </form>
  );
}
