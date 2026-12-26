import type { Metadata } from 'next';
import Link from 'next/link';
import { cardClass, PageHeader, primaryButtonClass } from '@/components/UI';

export const metadata: Metadata = { title: 'About — Indian Bazaar' };

export default function AboutPage() {
  return <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8"><PageHeader eyebrow="Our story" title="Indian essentials, made simple" description="Indian Bazaar is a fictional demonstration storefront featuring Indian groceries, spices, pickles, and handloom pieces with clear INR pricing." /><div className="mt-10 grid gap-6 md:grid-cols-3"><section className={`${cardClass} p-6`}><h2 className="text-lg font-semibold text-slate-950">Thoughtful selection</h2><p className="mt-3 text-sm leading-6 text-slate-600">We bring together Indian groceries, spices, pickles, and handloom textiles in one easy-to-browse collection.</p></section><section className={`${cardClass} p-6`}><h2 className="text-lg font-semibold text-slate-950">Clear experience</h2><p className="mt-3 text-sm leading-6 text-slate-600">Product details, reviews, saved addresses, and order history are all part of one connected account.</p></section><section className={`${cardClass} p-6`}><h2 className="text-lg font-semibold text-slate-950">Demo with care</h2><p className="mt-3 text-sm leading-6 text-slate-600">This store uses fictional products and simulated payments. No real orders or charges are created.</p></section></div><div className="mt-10"><Link href="/store" className={primaryButtonClass}>Explore the collection</Link></div></div>;
}
