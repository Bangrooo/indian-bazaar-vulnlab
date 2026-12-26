import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';

export const metadata: Metadata = { title: 'Sign in — Indian Bazaar' };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <AuthForm mode="login" />
    </div>
  );
}
