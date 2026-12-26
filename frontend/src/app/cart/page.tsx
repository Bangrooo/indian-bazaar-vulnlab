'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { errorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import { getCart, money, removeCartItem, updateCartItem, type Cart } from '@/lib/shopApi';
import { cardClass, EmptyState, Message, PageHeader, primaryButtonClass, secondaryButtonClass } from '@/components/UI';

export default function CartPage() {
  const [token, setToken] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const value = getAccessToken();
    setToken(value);
    if (!value) { setLoading(false); return; }
    getCart(value)
      .then(setCart)
      .catch((caught) => setError(errorMessage(caught, 'Unable to load cart')))
      .finally(() => setLoading(false));
  }, []);

  async function changeQuantity(productId: string, quantity: number) {
    if (!token || quantity < 1) return;
    setBusy(true);
    setError('');
    try { setCart(await updateCartItem(token, productId, quantity)); }
    catch (caught) { setError(errorMessage(caught, 'Unable to update cart')); }
    finally { setBusy(false); }
  }

  async function remove(productId: string) {
    if (!token) return;
    setBusy(true);
    setError('');
    try { setCart(await removeCartItem(token, productId)); }
    catch (caught) { setError(errorMessage(caught, 'Unable to remove item')); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12 text-slate-600">Loading your cart…</div>;
  if (!token) return <div className="mx-auto max-w-3xl px-4 py-12"><PageHeader title="Your cart" description="Sign in to view your saved items and continue to checkout." /><div className="mt-6"><Link href="/login" className={primaryButtonClass}>Sign in</Link></div></div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader eyebrow="Your selection" title="Shopping cart" description="Review your items before entering delivery and payment details." action={<Link href="/store" className="text-sm font-semibold text-indigo-600 hover:underline">Continue shopping</Link>} />
      {error && <div className="mt-6"><Message>{error}</Message></div>}
      {!cart || cart.items.length === 0 ? <div className="mt-8"><EmptyState title="Your cart is empty"><p className="mb-5">Explore the collection to find your next everyday essential.</p><Link href="/store" className={primaryButtonClass}>Browse products</Link></EmptyState></div> : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-4">
            {cart.items.map((item) => <article key={item.id} className={`${cardClass} p-5`}><div className="flex flex-wrap justify-between gap-4"><div><Link href={`/products/${item.product.slug || item.product.id}`} className="text-lg font-semibold text-slate-950 hover:text-indigo-600">{item.product.name}</Link><p className="mt-1 text-sm text-slate-500">{item.product.category} · {money(item.product.priceCents)} each</p></div><p className="font-bold text-slate-950">{money(item.product.priceCents * item.quantity)}</p></div><div className="mt-5 flex flex-wrap items-center gap-3"><div className="flex items-center rounded-lg border border-slate-300"><button type="button" aria-label={`Decrease ${item.product.name} quantity`} disabled={busy || item.quantity <= 1} onClick={() => void changeQuantity(item.productId, item.quantity - 1)} className="px-3 py-2 text-lg disabled:opacity-40">−</button><span className="min-w-10 text-center text-sm">Qty {item.quantity}</span><button type="button" aria-label={`Increase ${item.product.name} quantity`} disabled={busy || item.quantity >= item.product.stock} onClick={() => void changeQuantity(item.productId, item.quantity + 1)} className="px-3 py-2 text-lg disabled:opacity-40">+</button></div><button type="button" disabled={busy} onClick={() => void remove(item.productId)} className={`${secondaryButtonClass} ml-auto text-red-600`}>Remove</button></div></article>)}
          </div>
          <aside className={`${cardClass} h-fit p-5`}><h2 className="text-lg font-semibold text-slate-950">Order summary</h2><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{money(cart.subtotalCents)}</span></div><div className="flex justify-between text-slate-600"><span>Shipping</span><span>Calculated at checkout</span></div><div className="border-t border-slate-200 pt-3 flex justify-between text-lg font-bold text-slate-950"><span>Subtotal</span><span>{money(cart.subtotalCents)}</span></div></div><Link href="/checkout" className={`${primaryButtonClass} mt-6 w-full`}>Continue to checkout</Link><p className="mt-4 text-xs leading-5 text-slate-500">Coupons and shipping are calculated from your cart on the checkout page.</p></aside>
        </div>
      )}
    </div>
  );
}
