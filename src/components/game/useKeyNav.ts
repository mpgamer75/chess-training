'use client';
import { useEffect } from 'react';

/** Flèches gauche / droite, Début et Fin pour parcourir les coups (sauf dans un champ de saisie). */
export function useKeyNav(ply: number, total: number, onNav: (p: number) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') onNav(Math.max(0, ply - 1));
      else if (e.key === 'ArrowRight') onNav(Math.min(total, ply + 1));
      else if (e.key === 'Home' || e.key === 'ArrowUp') onNav(0);
      else if (e.key === 'End' || e.key === 'ArrowDown') onNav(total);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ply, total, onNav, enabled]);
}
