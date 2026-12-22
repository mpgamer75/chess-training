'use client';
// Chapitres de guides joués jusqu'au bout sans erreur, gardés dans ce navigateur (exportés avec la progression).
import { useCallback, useEffect, useState } from 'react';

const KEY = 'ee.guides.v1';
type Done = Record<string, string>;
function read(): Done {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

export function useGuideProgress() {
  const [done, setDone] = useState<Done>({});
  useEffect(() => {
    // Lecture après le montage : le serveur ne connaît pas ce navigateur.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDone(read());
  }, []);
  const mark = useCallback((guide: string, chapter: string) => {
    const next = { ...read(), [`${guide}/${chapter}`]: new Date().toISOString() };
    setDone(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* navigation privée */
    }
  }, []);
  return { isDone: (guide: string, chapter: string) => !!done[`${guide}/${chapter}`], mark };
}
