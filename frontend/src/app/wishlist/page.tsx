'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cardClass, EmptyState, Message, PageHeader, primaryButtonClass, secondaryButtonClass } from '@/components/UI';
import { errorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import { addCartItem, getWishlist, money, removeWishlistItem, type Product } from '@/lib/shopApi';

export default function WishlistPage() {
  const [token, setToken] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const value = getAccessToken();
    setToken(value);
    if (!value) { setLoading(false); return; }
    getWishlist(value)
      .then((result) => setProducts(result.items.map((item) => item.product)))
      .catch((caught) => setError(errorMessage(caught, 'Unable to load your wish list')))
      .finally(() => setLoading(false));
  }, []);

  async function remove(product: Product) {
    if (!token) return;
    setBusy(product.id);
    setError('');
    try {
      await removeWishlistItem(token, product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setMessage(`${product.name} removed from your wish list.`);
    } catch (caught) { setError(errorMessage(caught, 'Unable to remove item')); }
    finally { setBusy(''); }
  }

  async function addToCart(product: Product) {
    if (!token) return;
    setBusy(product.id);
    setError('');
    try {
      await addCartItem(token, product.id);
      setMessage(`${product.name} added to your cart.`);
    } catch (caught) { setError(errorMessage(caught, 'Unable to add item')); }
    finally { setBusy(''); }
  }

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12 text-slate-600">Loading your wish list…</div>;
  if (!token) return <div className="mx-auto max-w-3xl px-4 py-12"><PageHeader title="Your wish list" description="Sign in to see products you have saved." /><div className="mt-6"><Link href="/login" className={primaryButtonClass}>Sign in</Link></div></div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader eyebrow="Saved for later" title="Your wish list" description="Keep track of products you are interested in." action={<Link href="/profile" className="text-sm font-semibold text-indigo-600">Back to profile</Link>} />
      {error && <div className="mt-6"><Message>{error}</Message></div>}{message && <div className="mt-4"><Message tone="success">{message}</Message></div>}
      {products.length === 0 ? <div className="mt-8"><EmptyState title="Your wish list is empty"><p className="mb-5">Save a product from its detail page to see it here.</p><Link href="/store" className={primaryButtonClass}>Explore products</Link></EmptyState></div> : <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{products.map((product) => <article key={product.id} className={`${cardClass} overflow-hidden`}><Link href={`/products/${product.slug || product.id}`} className="block aspect-[4/3] bg-slate-100">{product.imageUrl && <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />}</Link><div className="p-5"><p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">{product.category}</p><h2 className="mt-2 text-lg font-semibold text-slate-950"><Link href={`/products/${product.slug || product.id}`}>{product.name}</Link></h2><p className="mt-2 font-bold text-slate-950">{money(product.priceCents)}</p><div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={busy === product.id || product.stock === 0} onClick={() => void addToCart(product)} className={primaryButtonClass}>Add to cart</button><button type="button" disabled={busy === product.id} onClick={() => void remove(product)} className={secondaryButtonClass}>Remove</button></div></div></article>)}</div>}
    </div>
  );
}
