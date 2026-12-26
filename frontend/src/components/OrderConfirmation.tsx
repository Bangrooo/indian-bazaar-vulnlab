'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { errorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import { getOrder, money, type Order } from '@/lib/shopApi';
import { cardClass, Message, PageHeader, primaryButtonClass } from './UI';

export default function OrderConfirmation({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAccessToken();
    if (!token || !orderId) { setError('Sign in and open this confirmation from your order history.'); setLoading(false); return; }
    getOrder(token, orderId)
      .then((result) => setOrder(result.order))
      .catch((caught) => setError(errorMessage(caught, 'Unable to load this order')))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <div className="mx-auto max-w-3xl px-4 py-12 text-slate-600">Loading your confirmation…</div>;
  if (!order) return <div className="mx-auto max-w-3xl px-4 py-12"><Message>{error || 'Order not found.'}</Message><Link href="/orders" className="mt-5 inline-block text-sm font-semibold text-indigo-600">View order history</Link></div>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700" aria-hidden="true">✓</div><h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-950">Thank you for your order</h1><p className="mt-3 text-slate-600">Your fictional order has been confirmed. No real payment was charged.</p></div>
      <div className={`${cardClass} mt-8 p-6`}><div className="flex flex-wrap justify-between gap-3 border-b border-slate-200 pb-5"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Order number</p><p className="mt-1 text-lg font-bold text-slate-950">{order.orderNumber}</p></div><div className="text-right"><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status</p><p className="mt-1 font-semibold text-emerald-700">{order.status}</p></div></div><ul className="mt-5 space-y-3">{order.items.map((item) => <li key={item.id} className="flex justify-between gap-4 text-sm"><span className="text-slate-600">{item.productName} × {item.quantity}</span><span className="font-medium text-slate-900">{money(item.unitPriceCents * item.quantity)}</span></li>)}</ul><div className="mt-5 space-y-2 border-t border-slate-200 pt-5 text-sm"><div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{money(order.subtotalCents)}</span></div><div className="flex justify-between text-slate-600"><span>Discount</span><span>−{money(order.discountCents)}</span></div><div className="flex justify-between text-slate-600"><span>Shipping</span><span>{order.shippingCents === 0 ? 'Free' : money(order.shippingCents)}</span></div><div className="flex justify-between pt-2 text-lg font-bold text-slate-950"><span>Total</span><span>{money(order.totalCents)}</span></div></div>{order.payment && <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Simulated payment reference: {order.payment.reference}</p>}</div>
      <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/orders" className={primaryButtonClass}>View order history</Link><Link href="/store" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-indigo-500 hover:text-indigo-600">Continue shopping</Link></div>
    </div>
  );
}
