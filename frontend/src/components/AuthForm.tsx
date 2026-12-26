'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { errorMessage, login, register } from '@/lib/api';
import { saveAccessToken } from '@/lib/auth';
import { cardClass, inputClass, Message, primaryButtonClass } from './UI';

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const isRegister = mode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = isRegister ? await register({ name, email, password }) : await login({ email, password });
      saveAccessToken(result.token);
      router.push('/profile');
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught, 'Authentication failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`mx-auto max-w-md ${cardClass} p-6 sm:p-8`}>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">Indian Bazaar account</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-950">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">{isRegister ? 'Save your details, wish list, and orders in one place.' : 'Sign in to manage your orders, addresses, and wish list.'}</p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        {isRegister && <label className="block text-sm font-medium text-slate-700">Name<input className={`${inputClass} mt-1.5`} value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} autoComplete="name" required /></label>}
        <label className="block text-sm font-medium text-slate-700">Email<input className={`${inputClass} mt-1.5`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
        <label className="block text-sm font-medium text-slate-700">Password<input className={`${inputClass} mt-1.5`} type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={isRegister ? 8 : 1} maxLength={128} autoComplete={isRegister ? 'new-password' : 'current-password'} required /></label>
        {isRegister && <p className="text-xs leading-5 text-slate-500">Use at least 8 characters with a letter and a number. For this demo, use fictional details only.</p>}
        {error && <Message>{error}</Message>}
        <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>{submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="mt-5 text-sm text-slate-600">{isRegister ? 'Already have an account?' : 'Need an account?'} <Link href={isRegister ? '/login' : '/register'} className="font-semibold text-indigo-600 hover:underline">{isRegister ? 'Sign in' : 'Create one'}</Link></p>
    </div>
  );
}
