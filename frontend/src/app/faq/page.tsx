import type { Metadata } from 'next';
import { cardClass, PageHeader } from '@/components/UI';

export const metadata: Metadata = { title: 'FAQ — Indian Bazaar' };

const questions = [
  { question: 'Is this a real store?', answer: 'No. Indian Bazaar is a fictional demonstration storefront. Products, accounts, orders, and payments are for testing the shopping experience only.' },
  { question: 'Do I need to enter payment card details?', answer: 'No. Checkout uses a simulated payment flow and does not collect card credentials or charge a real account.' },
  { question: 'How does shipping work?', answer: 'Shipping is calculated when you review your order. Orders of ₹999 or more after discounts receive free shipping; smaller orders have a flat ₹99 demonstration shipping fee.' },
  { question: 'Can I save an address for later?', answer: 'Yes. After signing in, open Addresses from your profile to add, edit, or remove shipping and billing details.' },
  { question: 'Can I leave a product review?', answer: 'Yes. Signed-in customers can rate and review a product from its detail page. Store administrators can moderate reviews.' },
  { question: 'Where can I find my invoice?', answer: 'Open Order history from your profile. Each order has an Open invoice action that creates a printable HTML invoice.' },
];

export default function FaqPage() {
  return <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6"><PageHeader eyebrow="Help center" title="Frequently asked questions" description="Answers about this demonstration store and its shopping features." /><div className="mt-8 space-y-4">{questions.map((item) => <details key={item.question} className={`${cardClass} p-5`}><summary className="cursor-pointer font-semibold text-slate-950">{item.question}</summary><p className="mt-3 text-sm leading-6 text-slate-600">{item.answer}</p></details>)}</div></div>;
}
