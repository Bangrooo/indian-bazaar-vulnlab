'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cardClass, EmptyState, Message, PageHeader, primaryButtonClass, secondaryButtonClass } from '@/components/UI';
import { errorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import { getInvoice, getOrders, money, type Order } from '@/lib/shopApi';

export default function OrdersPage() {
  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const value = getAccessToken();
    setToken(value);
    if (!value) { setLoading(false); return; }
    getOrders(value)
      .then((result) => setOrders(result.orders))
      .catch((caught) => setError(errorMessage(caught, 'Unable to load orders')))
      .finally(() => setLoading(false));
  }, []);

  async function openInvoice(order: Order) {
    if (!token) return;
    setError('');
    try {
      const blob = await getInvoice(token, order.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (caught) { setError(errorMessage(caught, 'Unable to open invoice')); }
  }

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12 text-slate-600">Loading orders…</div>;
  if (!token) return <div className="mx-auto max-w-3xl px-4 py-12"><PageHeader title="Order history" description="Sign in to view your orders and invoices." /><div className="mt-6"><Link href="/login" className={primaryButtonClass}>Sign in</Link></div></div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader eyebrow="Your purchases" title="Order history" description="Review previous orders and open a printable invoice." action={<Link href="/store" className="text-sm font-semibold text-indigo-600">Continue shopping</Link>} />
      {error && <div className="mt-6"><Message>{error}</Message></div>}
      {orders.length === 0 ? <div className="mt-8"><EmptyState title="No orders yet"><p className="mb-5">Your completed checkouts will appear here.</p><Link href="/store" className={primaryButtonClass}>Start shopping</Link></EmptyState></div> : <div className="mt-8 space-y-4">{orders.map((order) => <article key={order.id} className={`${cardClass} p-5 sm:p-6`}><div className="flex flex-wrap justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{order.orderNumber}</p><p className="mt-2 text-sm text-slate-500">{new Date(order.createdAt).toLocaleString()} · <span className="font-medium text-slate-700">{order.status}</span></p></div><p className="text-lg font-bold text-slate-950">{money(order.totalCents)}</p></div><ul className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm text-slate-600">{order.items.map((item) => <li key={item.id} className="flex justify-between gap-4"><span>{item.productName} × {item.quantity}</span><span>{money(item.unitPriceCents * item.quantity)}</span></li>)}</ul><div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => void openInvoice(order)} className={secondaryButtonClass}>Open invoice</button><Link href={`/checkout/confirmation?order=${order.id}`} className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50">View confirmation</Link></div></article>)}</div>}
    </div>
  );
}
