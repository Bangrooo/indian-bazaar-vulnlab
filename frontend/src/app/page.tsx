'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import ProductCard from '@/components/ProductCard';
import { getProducts, type Product } from '@/lib/shopApi';

export default function HomePage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProducts()
      .then((result) => setProducts(result.products))
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Unable to load products'))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => Array.from(new Set(products.map((product) => product.category))), [products]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const term = search.trim();
    router.push(term ? `/store?search=${encodeURIComponent(term)}` : '/store');
  }

  return (
    <div>
      <section className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="flex flex-col justify-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">The Indian edit</p>
            <h1 className="mt-4 max-w-xl text-4xl font-bold tracking-tight sm:text-5xl">Indian essentials, thoughtfully selected.</h1>
            <p className="mt-5 max-w-lg text-lg leading-8 text-slate-300">Discover Indian groceries, aromatic spices, pickles, and handloom pieces. Quality products, clear INR prices, and a simple shopping experience.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/store" className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-indigo-100">Shop the collection</Link>
              <Link href="/about" className="rounded-lg border border-slate-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-white">Our story</Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl bg-indigo-600 p-6">
              <p className="text-sm font-medium text-indigo-100">Free delivery</p>
              <p className="mt-2 text-2xl font-bold">On orders over ₹999</p>
              <p className="mt-3 text-sm leading-6 text-indigo-100">Free delivery on your next Indian Bazaar order.</p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-900 p-6">
              <p className="text-sm font-medium text-slate-400">Indian collection</p>
              <p className="mt-2 text-2xl font-bold">Spices & handloom</p>
              <p className="mt-3 text-sm leading-6 text-slate-400">Explore Indian groceries, spices, pickles, and woven textiles.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <form onSubmit={submitSearch} className="flex flex-col gap-3 sm:flex-row" role="search">
          <label htmlFor="home-search" className="sr-only">Search products</label>
          <input id="home-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the collection" className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200" />
          <button type="submit" className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700">Search</button>
        </form>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">Shop by category</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Find your Indian favorite</h2>
          </div>
          <Link href="/store" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">View all products</Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {categories.map((category) => <Link key={category} href={`/store?category=${encodeURIComponent(category)}`} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-500 hover:text-indigo-600">{category}</Link>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">Featured</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Selected for you</h2>
          </div>
          <Link href="/store" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">Shop all</Link>
        </div>
        {error && <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {loading ? <p className="mt-8 text-slate-600">Loading the collection…</p> : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.filter((product) => product.featured).slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
        {!loading && products.filter((product) => product.featured).length === 0 && <p className="mt-8 text-slate-600">New featured products are coming soon.</p>}
      </section>
    </div>
  );
}
