import { BookOpenText, ChartBar, ClipboardText, Crosshair, GraduationCap, Horse, House, MagnifyingGlassPlus, PuzzlePiece, Trophy, type Icon } from '@phosphor-icons/react';

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
  /** Présent dans la barre du bas sur téléphone. */
  mobile?: boolean;
}

export const NAV: NavItem[] = [
  { href: '/', label: 'Accueil', icon: House, mobile: true },
  { href: '/jouer', label: 'Jouer', icon: Horse, mobile: true },
  { href: '/cours', label: 'Cours', icon: GraduationCap, mobile: true },
  { href: '/exercices', label: 'Exercices', icon: PuzzlePiece, mobile: true },
  { href: '/revue', label: 'Mes parties', icon: ClipboardText },
  { href: '/stats', label: 'Progrès', icon: ChartBar },
  { href: '/ouvertures', label: 'Ouvertures', icon: BookOpenText },
  { href: '/mats', label: 'Mats', icon: Crosshair },
  { href: '/parties', label: 'Parties célèbres', icon: Trophy },
  { href: '/analyse', label: 'Analyse', icon: MagnifyingGlassPlus },
];

export const isActive = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/'));
