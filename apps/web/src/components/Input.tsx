'use client';
import { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/cn';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  { label, error, hint, className, id, ...rest },
  ref,
) {
  const inputId = id ?? `in-${Math.random().toString(36).slice(2, 7)}`;
  return (
    <label htmlFor={inputId} className="block">
      {label && <span className="mb-1 block text-xs font-medium text-kite-muted">{label}</span>}
      <input
        ref={ref}
        id={inputId}
        className={cn(
          'h-11 w-full rounded-md border border-kite-border bg-white px-3 text-sm outline-none',
          'focus:border-kite-blue focus:ring-2 focus:ring-kite-blue-soft',
          error && 'border-kite-sell focus:border-kite-sell focus:ring-red-100',
          className,
        )}
        {...rest}
      />
      {error ? (
        <span className="mt-1 block text-xs text-kite-sell">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-kite-muted">{hint}</span>
      ) : null}
    </label>
  );
});
