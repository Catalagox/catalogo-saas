
"use client";

import { Check } from "lucide-react";

interface PricingCardProps {
  id?: string;
  title: string;
  price: string;
  period: string;
  badgeText: string;
  badgeColor: string;
  features: string[];
  isPopular?: boolean;
  subPriceText?: string;
  isLoading: boolean;
  isDisabled: boolean;
  onSubmit: () => void;
}

export default function PricingCard({
  id,
  title,
  price,
  period,
  badgeText,
  badgeColor,
  features,
  isPopular = false,
  subPriceText,
  isLoading,
  isDisabled,
  onSubmit,
}: PricingCardProps) {
  return (
    <article id={id} className={`scroll-mt-24 target:ring-4 target:ring-emerald-500 flex h-full flex-col rounded-2xl border bg-white p-6 shadow-sm sm:p-7 ${isPopular ? "border-emerald-600 ring-1 ring-emerald-600" : "border-slate-200"}`}>
      <header className="border-b border-slate-100 pb-5">
        <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${badgeColor}`}>{badgeText}</span>
        <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-4xl font-extrabold tracking-tight text-slate-900">{`$${price}`}</span>
          <span className="text-sm font-medium text-slate-600">USD {period}</span>
        </div>
        {subPriceText && <p className="mt-2 text-sm font-semibold text-emerald-800">{subPriceText}</p>}
      </header>
      <ul className="my-5 space-y-2.5">
        {features.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm leading-5 text-slate-700">
            <Check size={17} className="mt-px shrink-0 text-emerald-700" aria-hidden="true" />{item}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onSubmit} disabled={isDisabled}
        className={`mt-auto flex min-h-11 w-full items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isPopular ? "border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800" : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"}`}>
        {isLoading ? "Procesando…" : "Elegir este plan"}
      </button>
    </article>
  );
}
