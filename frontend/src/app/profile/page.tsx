'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { cardClass, inputClass, Message, PageHeader, primaryButtonClass, secondaryButtonClass } from '@/components/UI';
import { ApiError, changePassword, errorMessage, getProfile, logout, updateProfile, type PublicUser } from '@/lib/api';
import { clearAccessToken, getAccessToken } from '@/lib/auth';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.replace('/login'); return; }
    getProfile(token)
      .then((result) => { setUser(result.user); setName(result.user.name); setEmail(result.user.email); })
      .catch((caught) => {
        if (caught instanceof ApiError && caught.status === 401) { clearAccessToken(); router.replace('/login'); return; }
        setError(errorMessage(caught, 'Unable to load your profile'));
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) { router.replace('/login'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await updateProfile(token, { name, email });
      setUser(result.user); setMessage('Profile updated.');
    } catch (caught) { setError(errorMessage(caught, 'Unable to update profile')); }
    finally { setBusy(false); }
  }

  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) { router.replace('/login'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await changePassword(token, currentPassword, newPassword);
      clearAccessToken();
      router.push('/login');
      setMessage(result.message);
    } catch (caught) { setError(errorMessage(caught, 'Unable to change password')); }
    finally { setBusy(false); }
  }

  async function signOut() {
    const token = getAccessToken();
    if (!token) { router.replace('/login'); return; }
    setBusy(true); setError('');
    try { await logout(token); }
    catch (caught) { if (!(caught instanceof ApiError && caught.status === 401)) setError(errorMessage(caught, 'Unable to log out')); }
    finally { clearAccessToken(); router.push('/login'); }
  }

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12 text-slate-600">Loading your profile…</div>;
  if (!user) return <div className="mx-auto max-w-3xl px-4 py-12"><Message>{error || 'Your profile is unavailable.'}</Message><Link href="/login" className="mt-5 inline-block text-sm font-semibold text-indigo-600">Return to sign in</Link></div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader eyebrow="Your account" title="Profile" description="Manage your personal details, saved addresses, wish list, and orders." action={<span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">{user.role}</span>} />
      {error && <div className="mt-6"><Message>{error}</Message></div>}{message && <div className="mt-4"><Message tone="success">{message}</Message></div>}
      <div className="mt-8 grid gap-4 sm:grid-cols-3"><Link href="/orders" className={`${cardClass} p-5 transition hover:border-indigo-300`}><h2 className="font-semibold text-slate-950">Orders</h2><p className="mt-2 text-sm text-slate-600">View order history and invoices.</p></Link><Link href="/addresses" className={`${cardClass} p-5 transition hover:border-indigo-300`}><h2 className="font-semibold text-slate-950">Addresses</h2><p className="mt-2 text-sm text-slate-600">Manage shipping and billing details.</p></Link><Link href="/wishlist" className={`${cardClass} p-5 transition hover:border-indigo-300`}><h2 className="font-semibold text-slate-950">Wish list</h2><p className="mt-2 text-sm text-slate-600">Review your saved products.</p></Link></div>
      {user.role === 'ADMIN' && <Link href="/admin" className="mt-4 inline-flex text-sm font-semibold text-indigo-600 hover:underline">Open store administration →</Link>}
      <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
        <section className={`${cardClass} p-5 sm:p-6`}><h2 className="text-xl font-semibold text-slate-950">Personal details</h2><form onSubmit={saveProfile} className="mt-5 space-y-4"><label className="block text-sm font-medium text-slate-700">Name<input className={`${inputClass} mt-1.5`} value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required /></label><label className="block text-sm font-medium text-slate-700">Email<input className={`${inputClass} mt-1.5`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><button type="submit" disabled={busy} className={primaryButtonClass}>{busy ? 'Saving…' : 'Save changes'}</button></form></section>
        <section className={`${cardClass} p-5 sm:p-6`}><h2 className="text-xl font-semibold text-slate-950">Change password</h2><p className="mt-2 text-sm leading-6 text-slate-500">Changing your password signs out all active sessions.</p><form onSubmit={updatePassword} className="mt-5 space-y-4"><label className="block text-sm font-medium text-slate-700">Current password<input className={`${inputClass} mt-1.5`} type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required /></label><label className="block text-sm font-medium text-slate-700">New password<input className={`${inputClass} mt-1.5`} type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} maxLength={128} autoComplete="new-password" required /></label><button type="submit" disabled={busy} className={secondaryButtonClass}>{busy ? 'Updating…' : 'Update password'}</button></form></section>
      </div>
      <button type="button" onClick={() => void signOut()} disabled={busy} className="mt-8 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-red-300 hover:text-red-600">Log out</button>
    </div>
  );
}
