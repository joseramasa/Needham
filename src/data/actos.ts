export interface Acto {
  num: string;
  titulo: string;
  subtitulo: string;
  href?: string; // si existe, está disponible
  estado: 'disponible' | 'proximamente';
  extra?: boolean; // true = extensión más allá del libro de Needham
}

// Los cinco actos de "Visual Differential Geometry and Forms" (Needham, 2021)
export const actos: Acto[] = [
  {
    num: 'I',
    titulo: 'La naturaleza del espacio',
    subtitulo: 'Geometrías euclídea, esférica e hiperbólica; el círculo que revela la curvatura',
    href: 'actos/naturaleza-del-espacio',
    estado: 'disponible',
  },
  {
    num: 'II',
    titulo: 'La métrica',
    subtitulo: 'Geometría intrínseca, mapas conformes y el plano hiperbólico',
    href: 'actos/la-metrica',
    estado: 'disponible',
  },
  {
    num: 'III',
    titulo: 'Curvatura',
    subtitulo: 'Curvaturas principales, curvatura de Gauss y el Theorema Egregium',
    href: 'actos/curvatura',
    estado: 'disponible',
  },
  {
    num: 'IV',
    titulo: 'Transporte paralelo',
    subtitulo: 'Holonomía: cómo un vector mide la curvatura que rodea',
    href: 'actos/transporte-paralelo',
    estado: 'disponible',
  },
  {
    num: 'V',
    titulo: 'Formas',
    subtitulo: '1-formas, producto cuña, derivada exterior y Maxwell',
    href: 'actos/formas',
    estado: 'disponible',
  },
  {
    num: 'VI',
    titulo: 'De la geometría a la cuántica',
    subtitulo: 'Esfera de Bloch, fase de Berry, espinores y la fibración de Hopf',
    href: 'actos/cuantica-espinores',
    estado: 'disponible',
    extra: true,
  },
  {
    num: 'VII',
    titulo: 'Grupos de Lie',
    subtitulo: 'El mapa exponencial, el boost de Lorentz y la esfera celeste',
    href: 'actos/grupos-de-lie',
    estado: 'disponible',
    extra: true,
  },
  {
    num: 'VIII',
    titulo: 'La forma de la simetría: fibrados y gauge',
    subtitulo: 'El grupo como variedad, los fibrados y la teoría gauge (Aharonov–Bohm)',
    href: 'actos/fibrados-gauge',
    estado: 'disponible',
    extra: true,
  },
];
