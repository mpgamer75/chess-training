'use client';
// Réglages de l'utilisateur, gardés dans ce navigateur (confort personnel, rien de critique).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setSoundEnabled } from '@/lib/sound';

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  board: 'encre' | 'tournoi' | 'bois' | 'ardoise' | 'carbone';
  sound: boolean;
  coordinates: boolean;
  /** Le coach note chaque coup pendant les parties contre les bots. */
  coach: boolean;
  /** Promotion automatique en dame. */
  autoQueen: boolean;
  /** Montrer les coups possibles. */
  legalDots: boolean;
  animation: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system', board: 'encre', sound: true, coordinates: true, coach: true, autoQueen: false, legalDots: true, animation: true,
};
import { SETTINGS_KEY as KEY } from '@/lib/settings-boot';


const Ctx = createContext<{ settings: Settings; set: (p: Partial<Settings>) => void }>({ settings: DEFAULT_SETTINGS, set: () => {} });

function read(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => {
    // Lecture après le montage : le rendu serveur ne connaît pas le navigateur.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(read());
  }, []);
  useEffect(() => {
    const d = document.documentElement;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      d.dataset.theme = settings.theme === 'system' ? (mq.matches ? 'dark' : 'light') : settings.theme;
      d.dataset.board = settings.board;
    };
    apply();
    setSoundEnabled(settings.sound);
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings]);
  const set = useCallback((p: Partial<Settings>) => {
    setSettings((s) => {
      const n = { ...s, ...p };
      try {
        localStorage.setItem(KEY, JSON.stringify(n));
      } catch {
        /* navigation privée */
      }
      return n;
    });
  }, []);
  const value = useMemo(() => ({ settings, set }), [settings, set]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);

/** Thème réellement affiché (clair ou sombre), en suivant les changements. */
export function useResolvedTheme(): 'light' | 'dark' {
  const [t, setT] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    const d = document.documentElement;
    const read = () => setT(d.dataset.theme === 'dark' ? 'dark' : 'light');
    read();
    const mo = new MutationObserver(read);
    mo.observe(d, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return t;
}
