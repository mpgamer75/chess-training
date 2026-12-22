'use client';
// Contrôles de base, une seule famille : rectangles à rayon 6 px, encre pour l'action principale.
import { forwardRef } from 'react';

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'md' | 'lg' | 'sm' };

const VARIANT = {
  primary: 'bg-ink-fill text-on-ink hover:bg-ink-hover',
  secondary: 'bg-sheet text-text border border-rule-strong hover:border-ink hover:text-ink',
  ghost: 'text-muted hover:bg-sheet-2 hover:text-text',
  danger: 'bg-sheet text-danger border border-rule-strong hover:border-danger',
};
const SIZE = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-4 text-[15px]', lg: 'h-12 px-6 text-base' };

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'secondary', size = 'md', className = '', ...p }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      {...p}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
    />
  );
});

export function Segmented<T extends string | number>({ value, options, onChange, label, className = '' }: { value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void; label: string; className?: string }) {
  // Groupe de boutons radio : une seule tabulation, puis les flèches changent le choix.
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const i = (options.findIndex((o) => o.value === value) + d + options.length) % options.length;
    onChange(options[i].value);
    e.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')[i]?.focus();
  };
  const none = !options.some((o) => o.value === value);
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className={`inline-flex rounded-md border border-rule-strong bg-sheet-2 p-0.5 ${className}`}>
      {options.map((o, i) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value || (none && i === 0) ? 0 : -1} onClick={() => onChange(o.value)}
          className={`h-10 min-w-11 flex-[1_0_auto] rounded-[4px] px-3 text-sm font-semibold whitespace-nowrap transition-colors ${o.value === value ? 'bg-sheet text-ink ring-1 ring-rule-strong' : 'text-muted hover:text-text'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block text-[15px] font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <span className="relative inline-flex">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-7 w-12 rounded-full bg-rule-strong transition-colors peer-checked:bg-ink-fill peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink" />
        <span className="absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

/** Titre de page : un h1 et une phrase, sans surtitre. */
export function PageHeader({ title, lead, children }: { title: string; lead?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-5">
      <div className="max-w-[62ch]">
        <h1 className="text-[26px] leading-tight font-bold sm:text-[30px]">{title}</h1>
        {lead && <p className="mt-1.5 text-[15px] text-muted">{lead}</p>}
      </div>
      {children}
    </header>
  );
}

export function Panel({ className = '', ...p }: React.HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' | 'aside' }) {
  return <section {...p} className={`rounded-lg border border-rule bg-sheet ${className}`} />;
}
