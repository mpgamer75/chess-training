'use client';
// Mode « Précision » : une partie collée (PGN ou FEN) reçoit la revue complète, sans être enregistrée.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, FloppyDisk, Target } from '@phosphor-icons/react';
import { SectionBand } from '@/components/ui/SectionBand';
import { Button, Panel } from '@/components/ui/controls';
import { clearDraft, readDraft, writeDraft } from '@/lib/client/draft';
import { getStore, type NewGame } from '@/lib/client/store';
import { withOpening } from '@/lib/importGames';
import { saveGames } from './saveGames';
import { ImportForm } from './ImportForm';
import { ReviewClient } from './ReviewClient';

export function PrecisionClient() {
  const router = useRouter();
  const fresh = useSearchParams().get('nouvelle') === '1';
  const [view, setView] = useState<'loading' | 'form' | 'review'>('loading');
  const [list, setList] = useState<{ games: NewGame[]; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Partie gardée dans l'onglet, lue après le montage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setView(readDraft() && !fresh ? 'review' : 'form');
  }, [fresh]);

  const open = async (g: NewGame) => {
    writeDraft(await withOpening(g));
    window.scrollTo({ top: 0 });
    // Sans « ?nouvelle=1 », un rechargement retrouve la partie.
    if (fresh) router.replace('/analyse/precision');
    setView('review');
  };
  const onGames = async (games: NewGame[], skipped: number) => {
    setError(null);
    if (games.length === 1) return open(games[0]);
    setList({ games, skipped });
  };
  const saveAll = async () => {
    if (!list) return;
    setSaving(true);
    setError(null);
    try {
      await saveGames(await getStore(), list.games);
      router.push('/revue');
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  if (view === 'loading') return <div className="min-h-dvh" aria-busy="true" />;
  if (view === 'review') return <ReviewClient id={null} onNew={() => { clearDraft(); setView('form'); }} />;
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 lg:px-8 lg:py-7">
      <SectionBand section="analyse" icon={Target} title="Précision d'une partie" lead="Colle une partie en PGN ou en FEN : précision des deux joueurs, note de chaque coup, graphique et moments clés. Rien n'est enregistré sans ton accord." />
      <Panel className="p-4 sm:p-5">
        <ImportForm submitLabel="Calculer la précision" icon={<Target size={18} />} onGames={onGames} />
      </Panel>
      {error && <p role="alert" className="mt-3 rounded-md bg-danger-tint px-3 py-2 text-danger">{error}</p>}
      {list && (
        <Panel className="mt-5 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule p-4">
            <div>
              <h2 className="font-semibold">{list.games.length} parties trouvées</h2>
              <p className="text-sm text-muted">Choisis celle à analyser.{list.skipped ? ` ${list.skipped} ignorée${list.skipped > 1 ? 's' : ''} : illisible${list.skipped > 1 ? 's' : ''} ou au-delà de 50.` : ''}</p>
            </div>
            <Button onClick={saveAll} disabled={saving}><FloppyDisk size={18} />{saving ? 'Enregistrement…' : 'Tout enregistrer dans Mes parties'}</Button>
          </div>
          <ul className="max-h-[480px] overflow-y-auto">
            {list.games.map((g, i) => (
              <li key={i} className="border-b border-rule last:border-0">
                <button type="button" onClick={() => open(g).catch((e: Error) => setError(e.message))} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-ink-tint">
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{g.white} contre {g.black}</span><span className="block text-sm text-muted">{g.result === '1/2-1/2' ? '½-½' : g.result} · {Math.ceil(g.moves.length / 2)} coups</span></span>
                  <ArrowRight size={18} className="shrink-0 text-ink" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <p className="mt-4 text-sm text-muted">Pour suivre tes progrès, enregistre plutôt tes parties dans <Link href="/revue" className="font-semibold text-ink underline underline-offset-2">Mes parties</Link>.</p>
    </div>
  );
}
