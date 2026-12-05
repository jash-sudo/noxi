'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function PublishGameForm() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(e.currentTarget);
    try {
      let thumbnailUrl = '';
      const file = form.get('thumbnail');
      if (file instanceof File && file.size) {
        const upload = new FormData();
        upload.set('file', file);
        upload.set('type', 'THUMBNAIL');
        const r = await fetch('/api/upload', { method: 'POST', body: upload });
        const asset = await r.json();
        if (!r.ok) throw new Error(asset.error);
        thumbnailUrl = asset.url;
      }
      const response = await fetch('/api/games', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: form.get('title'),
          description: form.get('description'),
          category: form.get('category'),
          thumbnailUrl,
        }),
      });
      const game = await response.json();
      if (!response.ok) throw new Error(game.error);
      router.push(`/games/${game.slug}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish this world.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" name="title" minLength={3} maxLength={80} required />
      </div>
      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" name="description" minLength={10} maxLength={4000} required />
      </div>
      <div className="field">
        <label htmlFor="category">Category</label>
        <select id="category" name="category">
          {['Adventure', 'Building', 'Roleplay', 'Puzzle', 'Racing', 'Social'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="thumbnail">Thumbnail image (PNG, JPEG, WebP, GIF; max 5 MB)</label>
        <input
          id="thumbnail"
          name="thumbnail"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
        />
      </div>
      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
      <button className="button" disabled={busy}>
        {busy ? 'Publishing…' : 'Publish world'}
      </button>
    </form>
  );
}
