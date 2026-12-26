'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getAccessToken } from '@/lib/auth';

const navigation = [
  { href: '/store', label: 'Shop' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/faq', label: 'FAQ' },
];

export default function Header() {
  const [signedIn, setSignedIn] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setSignedIn(Boolean(getAccessToken()));
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="Indian Bazaar home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">IB</span>
          <span className="text-lg font-bold tracking-tight text-slate-950">Indian Bazaar</span>
        </Link>
        <nav className="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-slate-600 md:order-none md:w-auto" aria-label="Main navigation">
          {navigation.map((item) => <Link key={item.href} href={item.href} className="transition-colors hover:text-indigo-600">{item.label}</Link>)}
        </nav>
        <div className="flex items-center gap-3 text-sm font-medium">
          <Link href={signedIn ? '/profile' : '/login'} className="text-slate-600 transition-colors hover:text-indigo-600">{signedIn ? 'Account' : 'Sign in'}</Link>
          {!signedIn && <Link href="/register" className="hidden text-slate-600 transition-colors hover:text-indigo-600 sm:inline">Create account</Link>}
          <Link href="/cart" className="rounded-lg bg-slate-950 px-4 py-2 text-white transition-colors hover:bg-indigo-600">Cart</Link>
        </div>
      </div>
    </header>
  );
}
