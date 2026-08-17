export interface Item {
  prompt: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Banco {
  acto: string;
  slug: string;
  es: Item[];
  en: Item[];
}

export const ejercicios: Banco[] = [
  {
    acto: 'VI',
    slug: 'actos/cuantica-espinores',
    es: [
      {
        prompt: 'Tras un giro de 2π, un espinor…',
        options: ['vuelve idéntico', 'vuelve con el signo cambiado', 'desaparece'],
        answer: 1,
        why: 'SU(2) cubre dos veces a SO(3). Hace falta 4π para cerrar de verdad — el truco del cinturón.',
      },
      {
        prompt: 'La fase de Berry de un lazo en la esfera de Bloch es…',
        options: ['el perímetro del lazo', '−½ del ángulo sólido encerrado', 'siempre cero'],
        answer: 1,
        why: 'γ = −Ω/2. Es la holonomía del Acto IV sobre el haz de estados: el mismo Gauss–Bonnet.',
      },
    ],
    en: [
      {
        prompt: 'After a 2π rotation, a spinor…',
        options: ['returns identical', 'returns with a minus sign', 'vanishes'],
        answer: 1,
        why: 'SU(2) double-covers SO(3). You need 4π to truly close — Dirac’s belt trick.',
      },
      {
        prompt: 'The Berry phase of a loop on the Bloch sphere is…',
        options: ['the loop’s perimeter', '−½ the enclosed solid angle', 'always zero'],
        answer: 1,
        why: 'γ = −Ω/2. Holonomy (Act IV) on the bundle of states: the same Gauss–Bonnet.',
      },
    ],
  },
  {
    acto: 'VII',
    slug: 'actos/grupos-de-lie',
    es: [
      {
        prompt: 'El mapa exponencial de un grupo de Lie…',
        options: ['manda el álgebra al grupo', 'manda el grupo al álgebra', 'es la estereográfica'],
        answer: 0,
        why: 'exp: 𝔤 → G. Es la geodésica que sale del origen en la dirección de un vector del álgebra.',
      },
      {
        prompt: 'Un boost de Lorentz es…',
        options: ['una rotación euclídea', 'una rotación hiperbólica del espaciotiempo', 'un cambio de unidades'],
        answer: 1,
        why: 'β = tanh φ, γ = cosh φ. Misma geometría hiperbólica del Acto II, con un signo menos en la métrica.',
      },
    ],
    en: [
      {
        prompt: 'The exponential map of a Lie group…',
        options: ['sends the algebra to the group', 'sends the group to the algebra', 'is stereographic projection'],
        answer: 0,
        why: 'exp: 𝔤 → G. The geodesic leaving the origin in the direction of an algebra vector.',
      },
      {
        prompt: 'A Lorentz boost is…',
        options: ['a Euclidean rotation', 'a hyperbolic rotation of spacetime', 'a change of units'],
        answer: 1,
        why: 'β = tanh φ, γ = cosh φ. The hyperbolic geometry of Act II, with a sign flip in the metric.',
      },
    ],
  },
  {
    acto: 'VIII',
    slug: 'actos/fibrados-gauge',
    es: [
      {
        prompt: 'El fibrado de Möbius…',
        options: ['es trivial (como un cilindro)', 'no admite una sección que no se anule', 'tiene K > 0'],
        answer: 1,
        why: 'Al dar la vuelta la fibra se invierte. No hay sección global no nula: el fibrado no es trivial.',
      },
      {
        prompt: 'En Aharonov–Bohm la fase depende de…',
        options: ['B a lo largo del camino', 'el flujo encerrado, aunque B = 0 en el camino', 'solo de la velocidad'],
        answer: 1,
        why: 'Δφ = ∮ A = Φ. Holonomía gauge: el vector detecta el agujero, no el campo local.',
      },
    ],
    en: [
      {
        prompt: 'The Möbius bundle…',
        options: ['is trivial (like a cylinder)', 'admits no nowhere-zero section', 'has K > 0'],
        answer: 1,
        why: 'Around the base the fibre flips. No global nowhere-zero section: the bundle is nontrivial.',
      },
      {
        prompt: 'In Aharonov–Bohm the phase depends on…',
        options: ['B along the path', 'the enclosed flux, even if B = 0 on the path', 'speed alone'],
        answer: 1,
        why: 'Δφ = ∮ A = Φ. Gauge holonomy: the vector feels the hole, not the local field.',
      },
    ],
  },
];

export function ejerciciosDe(slug: string, lang: 'es' | 'en' = 'es'): Item[] {
  return ejercicios.find((b) => b.slug === slug)?.[lang] ?? [];
}
