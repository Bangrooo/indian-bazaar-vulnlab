'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import AddressFields from '@/components/AddressFields';
import { cardClass, Message, PageHeader, primaryButtonClass, secondaryButtonClass } from '@/components/UI';
import { errorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import { createAddress, deleteAddress, listAddresses, updateAddress, type Address, type AddressInput } from '@/lib/shopApi';

const emptyForm: AddressInput = { label: 'Home', type: 'SHIPPING', isDefault: false, fullName: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'US' };

export default function AddressesPage() {
  const [token, setToken] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState<AddressInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const value = getAccessToken();
    setToken(value);
    if (!value) { setLoading(false); return; }
    listAddresses(value)
      .then((result) => setAddresses(result.addresses))
      .catch((caught) => setError(errorMessage(caught, 'Unable to load addresses')))
      .finally(() => setLoading(false));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (editingId) {
        const result = await updateAddress(token, editingId, form);
        setAddresses((current) => current.map((address) => address.id === editingId ? result.address : address));
        setMessage('Address updated.');
      } else {
        const result = await createAddress(token, form);
        setAddresses((current) => [...current, result.address]);
        setMessage('Address saved.');
      }
      setEditingId(null);
      setForm(emptyForm);
    } catch (caught) { setError(errorMessage(caught, 'Unable to save address')); }
    finally { setBusy(false); }
  }

  function edit(address: Address) {
    setEditingId(address.id);
    setForm({ label: address.label, type: address.type, isDefault: address.isDefault, fullName: address.fullName, line1: address.line1, line2: address.line2 ?? '', city: address.city, state: address.state, postalCode: address.postalCode, country: address.country });
    setMessage('');
    setError('');
  }

  async function remove(id: string) {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      await deleteAddress(token, id);
      setAddresses((current) => current.filter((address) => address.id !== id));
      setMessage('Address deleted.');
      if (editingId === id) { setEditingId(null); setForm(emptyForm); }
    } catch (caught) { setError(errorMessage(caught, 'Unable to delete address')); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12 text-slate-600">Loading addresses…</div>;
  if (!token) return <div className="mx-auto max-w-3xl px-4 py-12"><PageHeader title="Saved addresses" description="Sign in to manage your delivery addresses." /><div className="mt-6"><Link href="/login" className={primaryButtonClass}>Sign in</Link></div></div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader eyebrow="Your account" title="Saved addresses" description="Save shipping and billing details to make checkout faster." action={<Link href="/profile" className="text-sm font-semibold text-indigo-600">Back to profile</Link>} />
      {error && <div className="mt-6"><Message>{error}</Message></div>}{message && <div className="mt-4"><Message tone="success">{message}</Message></div>}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_420px]">
        <div className="space-y-4">{addresses.length === 0 ? <div className={`${cardClass} p-6 text-sm text-slate-600`}>No saved addresses yet. Add one using the form.</div> : addresses.map((address) => <article key={address.id} className={`${cardClass} p-5`}><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold text-slate-950">{address.label} <span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">{address.type}</span></p><p className="mt-2 text-sm leading-6 text-slate-600">{address.fullName}<br />{address.line1}{address.line2 ? `, ${address.line2}` : ''}<br />{address.city}, {address.state} {address.postalCode}<br />{address.country}</p></div>{address.isDefault && <span className="h-fit rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700">Default</span>}</div><div className="mt-4 flex gap-3"><button type="button" onClick={() => edit(address)} className={secondaryButtonClass}>Edit</button><button type="button" disabled={busy} onClick={() => void remove(address.id)} className="rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Delete</button></div></article>)}</div>
        <section className={`${cardClass} p-5 sm:p-6`}><h2 className="text-xl font-semibold text-slate-950">{editingId ? 'Edit address' : 'Add an address'}</h2><form onSubmit={save} className="mt-5 space-y-4"><div className="grid grid-cols-2 gap-3"><label className="text-sm font-medium text-slate-700">Label<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} required /></label><label className="text-sm font-medium text-slate-700">Type<select className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as 'SHIPPING' | 'BILLING' })}><option value="SHIPPING">Shipping</option><option value="BILLING">Billing</option></select></label></div><AddressFields value={form} onChange={(details) => setForm({ ...form, ...details })} prefix="address" /><label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.isDefault} onChange={(event) => setForm({ ...form, isDefault: event.target.checked })} className="h-4 w-4" />Make default for this address type</label><div className="flex gap-3"><button type="submit" disabled={busy} className={primaryButtonClass}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Save address'}</button>{editingId && <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} className={secondaryButtonClass}>Cancel</button>}</div></form></section>
      </div>
    </div>
  );
}
