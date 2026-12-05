import Link from 'next/link';
import { Panel } from '@blockstead/ui';
import { AuthForm } from '@/components/forms';
export default function Register() {
  return (
    <Panel title="Join Noxi">
      <p className="muted">Your free account starts with 100 coins.</p>
      <AuthForm mode="register" />
      <p>
        Already a member? <Link href="/login">Log in</Link>.
      </p>
    </Panel>
  );
}
