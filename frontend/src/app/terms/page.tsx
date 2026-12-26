import type { Metadata } from 'next';
import { cardClass, PageHeader } from '@/components/UI';

export const metadata: Metadata = { title: 'Terms — Indian Bazaar' };

export default function TermsPage() {
  return <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6"><PageHeader eyebrow="Legal" title="Terms and conditions" description="Terms for using the Indian Bazaar demonstration storefront." /><div className={`${cardClass} mt-8 space-y-6 p-6 text-sm leading-7 text-slate-600 sm:p-8`}><section><h2 className="text-lg font-semibold text-slate-950">Demonstration only</h2><p className="mt-2">Indian Bazaar is a fictional application. Products and accounts are sample content, and orders are not fulfilled.</p></section><section><h2 className="text-lg font-semibold text-slate-950">Simulated payments</h2><p className="mt-2">Checkout creates a simulated payment record only. Do not enter real card details, credentials, or sensitive personal information.</p></section><section><h2 className="text-lg font-semibold text-slate-950">Acceptable use</h2><p className="mt-2">Use the store to evaluate its shopping workflows. Do not attempt to disrupt the local service or access another person’s account.</p></section><section><h2 className="text-lg font-semibold text-slate-950">Changes</h2><p className="mt-2">These terms may be updated as the demonstration features evolve.</p></section></div></div>;
}
