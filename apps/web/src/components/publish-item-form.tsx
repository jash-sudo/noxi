'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function PublishItemForm() {
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const form = new FormData(e.currentTarget);
    try {
      let assetId = '';
      const file = form.get('file');
      if (file instanceof File && file.size) {
        const upload = new FormData();
        upload.set('file', file);
        upload.set('type', 'OTHER');
        const up = await fetch('/api/upload', { method: 'POST', body: upload });
        const uploaded = await up.json();
        if (!up.ok) throw new Error(uploaded.error);
        assetId = uploaded.id;
      }
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          description: form.get('description'),
          category: form.get('category'),
          price: form.get('price'),
          assetId,
        }),
      });
      const item = await response.json();
      if (!response.ok) throw new Error(item.error);
      setNotice('Your catalog item is live.');
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish the item.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="item-name">Item name</label>
        <input id="item-name" name="name" minLength={3} maxLength={80} required />
      </div>
      <div className="field">
        <label htmlFor="item-description">Description</label>
        <textarea
          id="item-description"
          name="description"
          minLength={5}
          maxLength={1000}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="item-category">Category</label>
        <select id="item-category" name="category">
          <option>Hat</option>
          <option>Shirt</option>
          <option>Pants</option>
          <option>Face</option>
          <option>Gear</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="item-price">Price in coins</label>
        <input
          id="item-price"
          name="price"
          type="number"
          min="0"
          max="50000"
          defaultValue="0"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="item-file">Preview image (optional, max 5 MB)</label>
        <input
          id="item-file"
          name="file"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
        />
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <button className="button" disabled={busy}>
        {busy ? 'Publishing…' : 'Publish item'}
      </button>
    </form>
  );
}
