import Link from 'next/link';
import { Panel } from '@blockstead/ui';
import { AuthForm } from '@/components/forms';
export default function Login() {
  return (
    <Panel title="Welcome back">
      <p className="muted">Log in to pick up where you left off.</p>
      <AuthForm mode="login" />
      <p>
        New here? <Link href="/register">Create an account</Link>.
      </p>
    </Panel>
  );
}
