'use client';

import type { AddressDetails } from '@/lib/shopApi';
import { inputClass } from './UI';

export default function AddressFields({ value, onChange, prefix }: { value: AddressDetails; onChange: (value: AddressDetails) => void; prefix: string }) {
  function update(field: keyof AddressDetails, fieldValue: string) {
    onChange({ ...value, [field]: fieldValue });
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">Full name<input className={`${inputClass} mt-1.5`} value={value.fullName} onChange={(event) => update('fullName', event.target.value)} autoComplete={`${prefix} name`} required /></label>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">Address line 1<input className={`${inputClass} mt-1.5`} value={value.line1} onChange={(event) => update('line1', event.target.value)} autoComplete={`${prefix} address-line1`} required /></label>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">Address line 2 (optional)<input className={`${inputClass} mt-1.5`} value={value.line2 ?? ''} onChange={(event) => update('line2', event.target.value)} autoComplete={`${prefix} address-line2`} /></label>
      <label className="text-sm font-medium text-slate-700">City<input className={`${inputClass} mt-1.5`} value={value.city} onChange={(event) => update('city', event.target.value)} autoComplete={`${prefix} address-level2`} required /></label>
      <label className="text-sm font-medium text-slate-700">State / region<input className={`${inputClass} mt-1.5`} value={value.state} onChange={(event) => update('state', event.target.value)} autoComplete={`${prefix} address-level1`} required /></label>
      <label className="text-sm font-medium text-slate-700">Postal code<input className={`${inputClass} mt-1.5`} value={value.postalCode} onChange={(event) => update('postalCode', event.target.value)} autoComplete={`${prefix} postal-code`} required /></label>
      <label className="text-sm font-medium text-slate-700">Country<input className={`${inputClass} mt-1.5`} value={value.country} onChange={(event) => update('country', event.target.value)} autoComplete={`${prefix} country-name`} required /></label>
    </div>
  );
}
