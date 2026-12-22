// Outils des guides de systèmes : position clé, libellés des chapitres, adresses.
import type { GuideChapter, OpeningGuide } from '@/content/types';
import { playSans, START_FEN } from './chess';

export const chapterSans = (c: GuideChapter) => c.moves.split(' ');
export const chapterPre = (c: GuideChapter) => c.pre?.split(' ') ?? [];
export const chapterHref = (g: OpeningGuide, c: GuideChapter) => `/ouvertures/systemes/${g.id}/${c.id}`;
/** Position finale d'un chapitre : c'est la structure à retenir. */
export const chapterFen = (c: GuideChapter) => playSans(START_FEN, [...chapterPre(c), ...chapterSans(c)]).fen();
export const KIND_LABEL: Record<GuideChapter['kind'], string> = {
  montage: 'Montage', plan: 'Plan', variante: 'Réponse adverse', piege: 'Piège à tendre', eviter: 'Piège à éviter', partie: 'Partie modèle',
};
