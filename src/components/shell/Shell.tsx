'use client';
// Coque de l'application : rail à l'encre sur grand écran, barre d'onglets et feuille « Plus » sur téléphone.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { DotsThreeOutline, GearSix, X } from '@phosphor-icons/react';
import { NAV, isActive } from './nav';
import { SettingsPanel } from './SettingsPanel';
import { AccessCodeDialog } from './AccessCodeDialog';

function Logo() {
  return (
    <span aria-hidden className="grid h-9 w-9 grid-cols-2 grid-rows-2 overflow-hidden rounded-[5px] ring-1 ring-white/30">
      <span className="bg-white/90" />
      <span className="bg-white/25" />
      <span className="bg-white/25" />
      <span className="bg-white/90" />
    </span>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const [settings, setSettings] = useState(false);
  const moreRef = useRef<HTMLDialogElement>(null);
  const settingsRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = moreRef.current;
    if (!d) return;
    if (more && !d.open) d.showModal();
    if (!more && d.open) d.close();
  }, [more]);
  useEffect(() => {
    const d = settingsRef.current;
    if (!d) return;
    if (settings && !d.open) d.showModal();
    if (!settings && d.open) d.close();
  }, [settings]);
  // Changer de page ferme la feuille.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMore(false), [pathname]);

  // Anciennes adresses (#cours, #revue-<id>…) de la version précédente.
  useEffect(() => {
    const h = location.hash.slice(1);
    if (!h || pathname !== '/') return;
    const [k, ...rest] = h.split('-');
    const id = rest.join('-');
    const map: Record<string, string> = { cours: '/cours', ouvertures: '/ouvertures', mats: '/mats', exercices: '/exercices', parties: '/parties', jouer: '/jouer', revue: '/revue', analyse: '/analyse' };
    if (map[k]) location.replace(map[k] + (k === 'revue' && id ? '/' + id : ''));
  }, [pathname]);

  const mobileItems = NAV.filter((n) => n.mobile);
  const moreItems = NAV.filter((n) => !n.mobile);
  const moreActive = moreItems.some((n) => isActive(pathname, n.href));

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[76px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-sheet focus:px-3 focus:py-2">Aller au contenu</a>

      {/* Rail (≥ 1024 px) */}
      <nav aria-label="Navigation principale" className="sticky top-0 hidden h-dvh flex-col items-stretch gap-1 overflow-y-auto bg-rail px-2 py-3 text-[var(--rail-text)] lg:flex">
        <Link href="/" className="mb-3 flex flex-col items-center gap-1 rounded-md py-1 text-[11px] font-semibold text-[var(--rail-active)]" aria-label="Échiquier école, accueil">
          <Logo />
        </Link>
        {NAV.map((n) => {
          const active = isActive(pathname, n.href);
          return (
            <Link key={n.href} href={n.href} aria-current={active ? 'page' : undefined}
              className={`group flex flex-col items-center gap-1 rounded-md px-0.5 py-1.5 text-center text-[11px] leading-tight font-medium transition-colors ${active ? 'text-[var(--rail-active)]' : 'hover:text-[var(--rail-active)]'}`}>
              <span className={`grid h-9 w-11 place-items-center rounded-lg transition-[background-color,transform] duration-150 group-active:scale-95 ${active ? 'bg-white shadow-[0_2px_8px_rgb(0_0_0/0.25)]' : 'group-hover:bg-white/12'}`} style={active ? { color: `var(--sec-${n.section})` } : undefined}>
                <n.icon size={22} weight={active ? 'fill' : 'regular'} />
              </span>
              <span className="condensed">{n.label}</span>
            </Link>
          );
        })}
        <button type="button" onClick={() => setSettings(true)} className="mt-auto flex flex-col items-center gap-1 rounded-md px-1 py-2 text-[11px] font-medium hover:bg-white/8 hover:text-[var(--rail-active)]">
          <GearSix size={24} />
          <span className="condensed">Réglages</span>
        </button>
      </nav>

      <main id="main" className="min-w-0 pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0">{children}</main>

      {/* Barre d'onglets (téléphone et tablette) */}
      <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-rail pb-[env(safe-area-inset-bottom)] text-[var(--rail-text)] lg:hidden">
        <ul className="grid grid-cols-5">
          {mobileItems.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={active ? 'page' : undefined} className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? 'text-[var(--rail-active)]' : ''}`}>
                  <span className={`grid h-8 w-12 place-items-center rounded-full ${active ? 'bg-white' : ''}`} style={active ? { color: `var(--sec-${n.section})` } : undefined}>
                    <n.icon size={22} weight={active ? 'fill' : 'regular'} />
                  </span>
                  {n.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" className={`flex h-16 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${moreActive ? 'text-[var(--rail-active)]' : ''}`}>
              <DotsThreeOutline size={24} weight={moreActive ? 'fill' : 'regular'} />
              Plus
            </button>
          </li>
        </ul>
      </nav>

      {/* Feuille « Plus » */}
      <dialog ref={moreRef} onClose={() => setMore(false)} className="mt-auto mb-0 w-full max-w-none rounded-t-xl border-t border-rule bg-sheet p-0 text-text backdrop:bg-black/45 lg:hidden"
        onClick={(e) => { if (e.target === e.currentTarget) setMore(false); }}>
        <div className="pb-[calc(12px+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between px-4 pt-3 pb-1">
            <h2 className="font-semibold">Plus</h2>
            <button type="button" aria-label="Fermer" onClick={() => setMore(false)} className="grid h-11 w-11 place-items-center rounded-md hover:bg-sheet-2"><X size={20} /></button>
          </div>
          <ul className="grid grid-cols-3 gap-1 px-3">
            {moreItems.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-lg text-center text-[13px] font-medium ${isActive(pathname, n.href) ? 'bg-ink-tint text-ink' : 'hover:bg-sheet-2'}`}>
                  <n.icon size={26} />
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => { setMore(false); setSettings(true); }} className="flex h-20 w-full flex-col items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium hover:bg-sheet-2">
                <GearSix size={26} />
                Réglages
              </button>
            </li>
          </ul>
        </div>
      </dialog>

      <dialog ref={settingsRef} onClose={() => setSettings(false)} className="m-auto w-[min(94vw,460px)] rounded-lg border border-rule bg-sheet p-0 text-text shadow-lift backdrop:bg-black/45"
        onClick={(e) => { if (e.target === e.currentTarget) setSettings(false); }}>
        <SettingsPanel onClose={() => setSettings(false)} />
      </dialog>

      <AccessCodeDialog />
    </div>
  );
}
