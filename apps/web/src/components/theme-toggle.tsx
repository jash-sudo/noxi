'use client';
import { useEffect, useState } from 'react';
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem('blockstead-theme') === 'dark';
    setDark(saved);
    document.documentElement.classList.toggle('dark', saved);
  }, []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('blockstead-theme', next ? 'dark' : 'light');
  }
  return (
    <button className="button small secondary" onClick={toggle} aria-label="Toggle dark mode">
      {dark ? '☀' : '☾'}
    </button>
  );
}
