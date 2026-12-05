import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ThemeToggle } from '@/components/theme-toggle';
import { PresenceHeartbeat } from '@/components/presence-heartbeat';

export const metadata: Metadata = {
  title: 'Noxi — Build, play, belong',
  description: 'A friendly world of community-made games and creations.',
};
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await getServerSession(authOptions);
  return (
    <html lang="en">
      <body>
        {session?.user?.id && <PresenceHeartbeat />}
        <header className="site-head">
          <div className="head-inner">
            <Link className="brand" href="/">
              ▰ NOXI
            </Link>
            <nav className="nav">
              <Link href="/games">Games</Link>
              <Link href="/catalog">Catalog</Link>
              <Link href="/groups">Groups</Link>
              <Link href="/forum">Forum</Link>
              <Link href="/messages">Messages</Link>
            </nav>
            <form action="/games" className="inline">
              <input
                className="search"
                name="q"
                aria-label="Search games"
                placeholder="Find a game…"
              />
              <button className="button small">Search</button>
            </form>
            <div className="account">
              {session?.user ? (
                <>
                  <Link href="/profile">{session.user.name}</Link>
                  <Link href="/notifications">Alerts</Link>
                  <Link href="/api/auth/signout">Sign out</Link>
                </>
              ) : (
                <>
                  <Link href="/login">Log in</Link>
                  <Link href="/register">Join</Link>
                </>
              )}
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className="shell">{children}</main>
        <footer className="footer">
          Noxi is an original community sandbox. Built for makers, players, and friends.
        </footer>
      </body>
    </html>
  );
}
