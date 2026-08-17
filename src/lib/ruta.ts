import { actos } from '../data/actos';

export interface Paso {
  slug: string;
  label: string;
  href: string;
}

export const curso: Paso[] = [
  { slug: 'prologo', label: 'Prólogo', href: 'prologo' },
  ...actos
    .filter((a) => !a.extra)
    .map((a) => ({
      slug: a.href!,
      label: `Acto ${a.num}`,
      href: a.href!,
    })),
  { slug: 'beyond', label: 'Beyond Needham', href: 'beyond' },
  ...actos
    .filter((a) => a.extra)
    .map((a) => ({
      slug: a.href!,
      label: `Acto ${a.num}`,
      href: a.href!,
    })),
];

export function vecinos(slug: string): { prev?: Paso; next?: Paso; i: number } {
  const i = curso.findIndex((p) => p.slug === slug);
  if (i < 0) return { i: -1 };
  return { prev: curso[i - 1], next: curso[i + 1], i };
}
