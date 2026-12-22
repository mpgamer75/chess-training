'use client';
// Nom de l'ouverture d'une partie, recalculé à chaque coup. Le livre est chargé une fois, à la demande.
import { useEffect, useMemo, useState } from 'react';
import { START_FEN } from '@/lib/chess';
import { loadBook, type OpeningBook, type OpeningHit } from '@/lib/openingBook';
import { guideFor, lineFor, type OpeningLink } from '@/lib/openingLinks';

export function useOpeningBook(): OpeningBook | null {
  const [book, setBook] = useState<OpeningBook | null>(null);
  useEffect(() => {
    let live = true;
    loadBook().then((b) => live && setBook(b)).catch(() => { /* sans livre, l'app marche : pas de nom affiché */ });
    return () => { live = false; };
  }, []);
  return book;
}

export interface OpeningInfo extends OpeningHit { link: OpeningLink | null }

export function useOpening(sans: string[], startFen = START_FEN): OpeningInfo | null {
  const book = useOpeningBook();
  // Au-delà de 40 demi-coups, le nom ne change plus.
  const id = sans.slice(0, 40).join(' ');
  return useMemo(() => {
    if (!book || !id) return null;
    const moves = id.split(' ');
    const hit = book.find(moves, startFen);
    return hit && { ...hit, link: guideFor(hit.name) ?? lineFor(book, moves, hit.family) };
  }, [book, id, startFen]);
}
