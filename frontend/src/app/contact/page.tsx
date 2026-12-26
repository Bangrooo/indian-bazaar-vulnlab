'use client';

import { useState, type FormEvent } from 'react';
import { cardClass, Message, PageHeader, primaryButtonClass, inputClass } from '@/components/UI';
import { errorMessage } from '@/lib/api';
import { submitContact } from '@/lib/shopApi';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function send(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await submitContact({ name, email, message });
      setNotice(result.notice);
      setName(''); setEmail(''); setMessage('');
    } catch (caught) { setError(errorMessage(caught, 'Unable to send your message')); }
    finally { setBusy(false); }
  }

  return <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8"><PageHeader eyebrow="Get in touch" title="Contact us" description="Send a question about the demonstration store. Your message is saved to the local contact inbox." /><div className="mt-8 grid items-start gap-8 md:grid-cols-[1fr_300px]"><form onSubmit={send} className={`${cardClass} p-6 sm:p-8`}><div className="space-y-4"><label className="block text-sm font-medium text-slate-700">Name<input className={`${inputClass} mt-1.5`} value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} autoComplete="name" required /></label><label className="block text-sm font-medium text-slate-700">Email<input className={`${inputClass} mt-1.5`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label><label className="block text-sm font-medium text-slate-700">Message<textarea className={`${inputClass} mt-1.5 min-h-36`} value={message} onChange={(event) => setMessage(event.target.value)} minLength={10} maxLength={5000} required placeholder="How can we help?" /></label></div>{error && <div className="mt-4"><Message>{error}</Message></div>}{notice && <div className="mt-4"><Message tone="success">{notice}</Message></div>}<button type="submit" disabled={busy} className={`${primaryButtonClass} mt-5`}>{busy ? 'Sending…' : 'Send message'}</button></form><aside className={`${cardClass} p-6`}><h2 className="text-lg font-semibold text-slate-950">Before you write</h2><p className="mt-3 text-sm leading-6 text-slate-600">Please use fictional information only. This local demonstration does not provide real customer support or process payments.</p><p className="mt-4 text-sm leading-6 text-slate-600">For shopping help, see the FAQ or review your saved order details.</p></aside></div></div>;
}
