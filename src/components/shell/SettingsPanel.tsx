'use client';
import { useRef, useState } from 'react';
import { DownloadSimple, UploadSimple, X } from '@phosphor-icons/react';
import { useSettings, type Settings } from '@/lib/client/settings';
import { Button, Segmented, Toggle } from '@/components/ui/controls';
import { exportBackup, importBackup, parseBackup } from '@/lib/client/backup';

const BOARDS: { id: Settings['board']; name: string; light: string; dark: string }[] = [
  { id: 'encre', name: 'Encre', light: '#e8ecf5', dark: '#8195c3' },
  { id: 'tournoi', name: 'Tournoi', light: '#ebecd0', dark: '#739552' },
  { id: 'bois', name: 'Bois', light: '#f0d9b5', dark: '#b58863' },
  { id: 'ardoise', name: 'Ardoise', light: '#d9dde3', dark: '#6f7d8c' },
  { id: 'carbone', name: 'Carbone', light: '#f3f1e6', dark: '#c8a7b2' },
];

function BackupSection() {
  const file = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const download = () => {
    const b = exportBackup();
    const url = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `echiquier-ecole-progression-${b.at.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({ ok: true, text: 'Sauvegarde téléchargée. Ouvre-la sur ton autre appareil avec « Importer ».' });
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const r = parseBackup(await f.text());
    if ('error' in r) return setStatus({ ok: false, text: r.error });
    importBackup(r.data);
    setStatus({ ok: true, text: 'Progression importée. La page va se recharger.' });
    setTimeout(() => window.location.reload(), 900);
  };
  return (
    <div className="grid gap-2">
      <span className="text-sm font-semibold text-muted">Ma progression</span>
      <p className="text-sm text-muted">Leçons, exercices, erreurs à revoir et réglages sont gardés dans ce navigateur seulement. Exporte-les pour les retrouver sur un autre appareil.</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={download}><DownloadSimple size={16} />Exporter ma progression</Button>
        <Button size="sm" onClick={() => file.current?.click()}><UploadSimple size={16} />Importer une sauvegarde</Button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {status && <p className={`text-sm ${status.ok ? 'text-ok' : 'text-danger'}`} role={status.ok ? 'status' : 'alert'}>{status.text}</p>}
    </div>
  );
}

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { settings: s, set } = useSettings();
  return (
    <div className="grid gap-5 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Réglages</h2>
        <button type="button" aria-label="Fermer" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-md hover:bg-sheet-2"><X size={20} /></button>
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-semibold text-muted">Apparence</span>
        <Segmented label="Thème" value={s.theme} onChange={(theme) => set({ theme })} options={[{ value: 'system', label: 'Système' }, { value: 'light', label: 'Clair' }, { value: 'dark', label: 'Sombre' }]} />
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-semibold text-muted">Échiquier</span>
        <div role="radiogroup" aria-label="Couleurs de l'échiquier" className="grid grid-cols-5 gap-2">
          {BOARDS.map((b) => (
            <button key={b.id} type="button" role="radio" aria-checked={s.board === b.id} onClick={() => set({ board: b.id })}
              className={`grid gap-1 rounded-md p-1 text-xs font-medium ${s.board === b.id ? 'ring-2 ring-ink' : 'hover:bg-sheet-2'}`}>
              <span className="grid aspect-square grid-cols-2 overflow-hidden rounded-[3px]">
                <span style={{ background: b.light }} /><span style={{ background: b.dark }} /><span style={{ background: b.dark }} /><span style={{ background: b.light }} />
              </span>
              {b.name}
            </button>
          ))}
        </div>
      </div>
      <div className="sheet-ruled">
        <Toggle label="Coach pendant les parties" hint="Note chaque coup et montre le meilleur quand tu te trompes." checked={s.coach} onChange={(coach) => set({ coach })} />
        <Toggle label="Montrer les coups possibles" checked={s.legalDots} onChange={(legalDots) => set({ legalDots })} />
        <Toggle label="Coordonnées sur l'échiquier" checked={s.coordinates} onChange={(coordinates) => set({ coordinates })} />
        <Toggle label="Promotion automatique en dame" checked={s.autoQueen} onChange={(autoQueen) => set({ autoQueen })} />
        <Toggle label="Sons" checked={s.sound} onChange={(sound) => set({ sound })} />
        <Toggle label="Animer les pièces" checked={s.animation} onChange={(animation) => set({ animation })} />
      </div>
      <BackupSection />
    </div>
  );
}
