import type { Section } from '@/components/ui/sections';
import { BookOpenText, ChartBar, ClipboardText, Crosshair, GraduationCap, Horse, House, MagnifyingGlassPlus, PuzzlePiece, Trophy, type Icon } from '@phosphor-icons/react';

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
  /** Présent dans la barre du bas sur téléphone. */
  mobile?: boolean;
  section: Section;
}

export const NAV: NavItem[] = [
  { href: '/', label: 'Accueil', icon: House, mobile: true, section: 'jouer' },
  { href: '/jouer', label: 'Jouer', icon: Horse, mobile: true, section: 'jouer' },
  { href: '/cours', label: 'Cours', icon: GraduationCap, mobile: true, section: 'cours' },
  { href: '/exercices', label: 'Exercices', icon: PuzzlePiece, mobile: true, section: 'exo' },
  { href: '/revue', label: 'Mes parties', icon: ClipboardText, section: 'revue' },
  { href: '/stats', label: 'Progrès', icon: ChartBar, section: 'revue' },
  { href: '/ouvertures', label: 'Ouvertures', icon: BookOpenText, section: 'ouv' },
  { href: '/mats', label: 'Mats', icon: Crosshair, section: 'mats' },
  { href: '/parties', label: 'Parties célèbres', icon: Trophy, section: 'parties' },
  { href: '/analyse', label: 'Analyse', icon: MagnifyingGlassPlus, section: 'analyse' },
];

export const isActive = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/'));
