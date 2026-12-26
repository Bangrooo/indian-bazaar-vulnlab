'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import AddressFields from '@/components/AddressFields';
import { cardClass, inputClass, Message, PageHeader, primaryButtonClass, secondaryButtonClass } from '@/components/UI';
import { errorMessage, getProfile } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import { checkout, getCart, getCheckoutQuote, listAddresses, money, type Address, type AddressDetails, type Cart, type CheckoutQuote } from '@/lib/shopApi';

const emptyAddress: AddressDetails = { fullName: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'US' };

function details(address: Address): AddressDetails {
  return { fullName: address.fullName, line1: address.line1, line2: address.line2 ?? '', city: address.city, state: address.state, postalCode: address.postalCode, country: address.country };
}

export default function CheckoutPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [shipping, setShipping] = useState<AddressDetails>(emptyAddress);
  const [billing, setBilling] = useState<AddressDetails>(emptyAddress);
  const [sameBilling, setSameBilling] = useState(true);
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const value = getAccessToken();
    setToken(value);
    if (!value) { setLoading(false); return; }
    Promise.all([getCart(value), getProfile(value), listAddresses(value)])
      .then(([cartResult, profileResult, addressResult]) => {
        setCart(cartResult);
        const savedShipping = addressResult.addresses.find((address) => address.type === 'SHIPPING' && address.isDefault) ?? addressResult.addresses.find((address) => address.type === 'SHIPPING');
        const savedBilling = addressResult.addresses.find((address) => address.type === 'BILLING' && address.isDefault) ?? savedShipping;
        const initialShipping = savedShipping ? details(savedShipping) : { ...emptyAddress, fullName: profileResult.user.name };
        setShipping(initialShipping);
        setBilling(savedBilling ? details(savedBilling) : initialShipping);
        return getCheckoutQuote(value);
      })
      .then(setQuote)
      .catch((caught) => setError(errorMessage(caught, 'Unable to prepare checkout')))
      .finally(() => setLoading(false));
  }, []);

  async function applyCoupon() {
    if (!token) return;
    setQuoteBusy(true);
    setError('');
    setMessage('');
    try {
      const nextCoupon = coupon.trim();
      setQuote(await getCheckoutQuote(token, nextCoupon || undefined));
      setAppliedCoupon(nextCoupon);
      setMessage(nextCoupon ? `Coupon ${nextCoupon.toUpperCase()} applied.` : 'Coupon removed.');
    } catch (caught) { setError(errorMessage(caught, 'Unable to apply coupon')); }
    finally { setQuoteBusy(false); }
  }

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    if (!token || !cart || !quote) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await checkout(token, {
        couponCode: appliedCoupon || undefined,
        shippingAddress: shipping,
        billingAddress: sameBilling ? shipping : billing,
      });
      router.push(`/checkout/confirmation?order=${encodeURIComponent(result.order.id)}`);
    } catch (caught) { setError(errorMessage(caught, 'Checkout failed')); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-12 text-slate-600">Preparing checkout…</div>;
  if (!token) return <div className="mx-auto max-w-3xl px-4 py-12"><PageHeader title="Checkout" description="Sign in to continue with your cart." /><div className="mt-6"><Link href="/login" className={primaryButtonClass}>Sign in</Link></div></div>;
  if (!cart || cart.items.length === 0) return <div className="mx-auto max-w-3xl px-4 py-12"><PageHeader title="Your cart is empty" /><div className="mt-6"><Link href="/store" className={primaryButtonClass}>Browse products</Link></div></div>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader eyebrow="Almost there" title="Checkout" description="Enter your delivery details and review the order. Payment is simulated for this demonstration store." />
      {error && <div className="mt-6"><Message>{error}</Message></div>}
      {message && <div className="mt-4"><Message tone="success">{message}</Message></div>}
      <form onSubmit={placeOrder} className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className={`${cardClass} p-5 sm:p-6`}><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold text-slate-950">Shipping address</h2><Link href="/addresses" className="text-sm font-semibold text-indigo-600">Manage addresses</Link></div><div className="mt-5"><AddressFields value={shipping} onChange={setShipping} prefix="shipping" /></div></section>
          <section className={`${cardClass} p-5 sm:p-6`}><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold text-slate-950">Billing address</h2><label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={sameBilling} onChange={(event) => setSameBilling(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />Same as shipping</label></div>{!sameBilling && <div className="mt-5"><AddressFields value={billing} onChange={setBilling} prefix="billing" /></div>}</section>
          <section className={`${cardClass} p-5 sm:p-6`}><h2 className="text-xl font-semibold text-slate-950">Payment</h2><div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4"><p className="font-semibold text-indigo-900">Simulated payment</p><p className="mt-2 text-sm leading-6 text-indigo-700">No card details are collected and no real charge is made. Selecting the order button creates a fictional payment record.</p></div></section>
        </div>
        <aside className={`${cardClass} p-5 sm:p-6`}>
          <h2 className="text-xl font-semibold text-slate-950">Order summary</h2>
          <ul className="mt-5 space-y-3">{cart.items.map((item) => <li key={item.id} className="flex justify-between gap-3 text-sm"><span className="text-slate-600">{item.product.name} × {item.quantity}</span><span className="font-medium text-slate-900">{money(item.product.priceCents * item.quantity)}</span></li>)}</ul>
          <div className="mt-5 border-t border-slate-200 pt-5"><label className="block text-sm font-medium text-slate-700">Coupon code<div className="mt-1.5 flex gap-2"><input className={inputClass} value={coupon} onChange={(event) => setCoupon(event.target.value.toUpperCase())} placeholder="WELCOME10" /><button type="button" onClick={() => void applyCoupon()} disabled={quoteBusy} className={secondaryButtonClass}>{quoteBusy ? 'Checking…' : 'Apply'}</button></div></label>{appliedCoupon && <p className="mt-2 text-xs text-emerald-700">Applied: {appliedCoupon}</p>}</div>
          <div className="mt-5 space-y-3 border-t border-slate-200 pt-5 text-sm">{quote ? <><div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{money(quote.subtotalCents)}</span></div><div className="flex justify-between text-slate-600"><span>Discount</span><span>−{money(quote.discountCents)}</span></div><div className="flex justify-between text-slate-600"><span>Shipping</span><span>{quote.shippingCents === 0 ? 'Free' : money(quote.shippingCents)}</span></div><div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold text-slate-950"><span>Total</span><span>{money(quote.totalCents)}</span></div></> : <p className="text-slate-500">Totals are being calculated.</p>}</div>
          <button type="submit" disabled={busy || !quote} className={`${primaryButtonClass} mt-6 w-full`}>{busy ? 'Placing order…' : `Place order · ${quote ? money(quote.totalCents) : ''}`}</button>
          <p className="mt-3 text-center text-xs leading-5 text-slate-500">Free shipping on orders of ₹999 or more after discounts.</p>
        </aside>
      </form>
    </div>
  );
}

