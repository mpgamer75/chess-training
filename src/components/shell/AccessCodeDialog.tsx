'use client';
// Fenêtre de saisie du code d'accès, ouverte par le stockage Neon quand l'API répond 401.
import { useEffect, useRef, useState } from 'react';
import { LockKey } from '@phosphor-icons/react';
import { setCodeProvider } from '@/lib/client/store';

export function AccessCodeDialog() {
  const dlg = useRef<HTMLDialogElement>(null);
  const [retry, setRetry] = useState(false);
  const resolver = useRef<((v: string | null) => void) | null>(null);
  const [code, setCode] = useState('');

  useEffect(() => {
    setCodeProvider((isRetry) => {
      setRetry(isRetry);
      setCode('');
      dlg.current?.showModal();
      return new Promise((res) => (resolver.current = res));
    });
    return () => setCodeProvider(null);
  }, []);

  const close = (v: string | null) => {
    dlg.current?.close();
    resolver.current?.(v);
    resolver.current = null;
  };

  return (
    <dialog ref={dlg} className="m-auto w-[min(92vw,400px)] rounded-lg border border-rule bg-sheet p-0 text-text shadow-lift backdrop:bg-black/50" onCancel={(e) => { e.preventDefault(); close(null); }}>
      <form className="grid gap-4 p-6" onSubmit={(e) => { e.preventDefault(); if (code.trim()) close(code.trim()); }}>
        <div className="flex items-center gap-3">
          <LockKey size={24} weight="duotone" className="text-ink" />
          <h2 className="text-lg font-semibold">Code d&apos;accès</h2>
        </div>
        <p className="text-sm text-muted">Tes parties sont protégées. Saisis le code défini dans Vercel (variable ACCESS_CODE). Il reste enregistré dans ce navigateur.</p>
        <label className="grid gap-1.5 text-sm font-medium">
          Code
          <input autoFocus type="password" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)}
            className="h-11 rounded-md border border-rule-strong bg-paper px-3 text-base outline-none focus:border-ink" aria-invalid={retry} aria-describedby={retry ? 'code-err' : undefined} />
        </label>
        {retry && <p id="code-err" role="alert" className="text-sm text-danger">Ce code est refusé. Vérifie la variable ACCESS_CODE et réessaie.</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => close(null)} className="h-11 rounded-md px-4 font-medium text-muted hover:bg-sheet-2">Continuer sans</button>
          <button type="submit" className="h-11 rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">Déverrouiller</button>
        </div>
      </form>
    </dialog>
  );
}
