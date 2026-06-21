export type Categoria = 'Fundamentos' | 'La métrica' | 'Curvatura' | 'Transporte paralelo' | 'Formas';

export interface Termino {
  termino: string;
  cat: Categoria;
  def: string; // texto llano (las fórmulas van en `formula`)
  formula?: string; // TeX (usar String.raw para conservar las barras)
  rel?: string[]; // términos relacionados
}

export const categorias: Categoria[] = [
  'Fundamentos',
  'La métrica',
  'Curvatura',
  'Transporte paralelo',
  'Formas',
];

// Ordenados por categoría; el buscador permite filtrar y buscar texto.
export const glosario: Termino[] = [
  // ---------- Fundamentos ----------
  {
    termino: 'Plano tangente',
    cat: 'Fundamentos',
    def: 'El plano que mejor aproxima a la superficie en un punto; contiene a todos los vectores velocidad de las curvas que pasan por él.',
    rel: ['Vector normal', 'Curvatura normal'],
  },
  {
    termino: 'Vector normal',
    cat: 'Fundamentos',
    def: 'Vector unitario perpendicular al plano tangente. Su variación al recorrer la superficie codifica cómo se dobla (mapa esférico).',
    rel: ['Plano tangente', 'Mapa esférico'],
  },
  {
    termino: 'Círculo osculador',
    cat: 'Fundamentos',
    def: 'El círculo que mejor «besa» a una curva en un punto. Su radio R es el radio de curvatura.',
    formula: String.raw`\kappa = \tfrac{1}{R}`,
    rel: ['Curvatura de una curva'],
  },
  {
    termino: 'Curvatura de una curva',
    cat: 'Fundamentos',
    def: 'Ritmo al que gira la dirección de una curva por unidad de longitud recorrida. Inversa del radio del círculo osculador.',
    formula: String.raw`\kappa = \mathrm{d}\vartheta/\mathrm{d}s`,
    rel: ['Círculo osculador'],
  },
  {
    termino: 'Geodésica',
    cat: 'Fundamentos',
    def: 'El camino «más recto» posible sobre una superficie: no gira hacia los lados (curvatura geodésica nula). Generaliza la línea recta. En la esfera, los círculos máximos.',
    rel: ['Curvatura geodésica', 'Transporte paralelo'],
  },
  {
    termino: 'Curvatura geodésica',
    cat: 'Fundamentos',
    def: 'La parte de la curvatura de una curva sobre la superficie que se ve «desde dentro» (el giro lateral). Es nula exactamente en las geodésicas.',
    rel: ['Geodésica'],
  },
  {
    termino: 'Isometría',
    cat: 'Fundamentos',
    def: 'Deformación que conserva todas las distancias medidas sobre la superficie. Doblar sin estirar es una isometría; arrugar o estirar no.',
    rel: ['Theorema Egregium', 'Curvatura intrínseca'],
  },

  {
    termino: 'Exceso angular',
    cat: 'Fundamentos',
    def: 'Lo que la suma de los ángulos de un triángulo geodésico se desvía de 180°. Es igual a la curvatura total encerrada (Gauss–Bonnet local): positivo en la esfera, negativo en el plano hiperbólico.',
    formula: String.raw`(\alpha+\beta+\gamma)-\pi=\iint\mathcal{K}\,dA`,
    rel: ['Triángulo geodésico', 'Curvatura de Gauss', 'Teorema de Gauss–Bonnet'],
  },
  {
    termino: 'Geometría no euclídea',
    cat: 'Fundamentos',
    def: 'Geometría en la que falla el axioma de las paralelas de Euclides: la esférica (K>0, ninguna paralela) y la hiperbólica (K<0, infinitas). La euclídea (K=0) es el caso intermedio.',
    rel: ['Plano hiperbólico', 'Curvatura de Gauss', 'Exceso angular'],
  },

  // ---------- La métrica (Acto II) ----------
  {
    termino: 'Métrica',
    cat: 'La métrica',
    def: 'También «primera forma fundamental». La regla local que da la distancia verdadera ds correspondiente a un pasito (du,dv) sobre el mapa. Contiene toda la geometría intrínseca.',
    formula: String.raw`\mathrm{d}s^2 = E\,\mathrm{d}u^2 + 2F\,\mathrm{d}u\,\mathrm{d}v + G\,\mathrm{d}v^2`,
    rel: ['Curvatura intrínseca', 'Geodésica', 'Mapa conforme'],
  },
  {
    termino: 'Mapa conforme',
    cat: 'La métrica',
    def: 'Aplicación que conserva los ángulos aunque deforme tamaños. En la métrica equivale a F=0, E=G (estiramiento igual en todas las direcciones, variable de punto a punto).',
    rel: ['Métrica', 'Proyección estereográfica', 'Disco de Poincaré'],
  },
  {
    termino: 'Proyección estereográfica',
    cat: 'La métrica',
    def: 'Mapa de la esfera al plano desde un polo. Es conforme y transforma circunferencias en circunferencias. Puente con el análisis complejo.',
    rel: ['Mapa conforme'],
  },
  {
    termino: 'Pseudoesfera',
    cat: 'La métrica',
    def: 'Superficie de revolución de la tractrix, con curvatura de Gauss constante negativa (K=-1). Modelo físico (pero incompleto) del plano hiperbólico.',
    rel: ['Plano hiperbólico', 'Curvatura de Gauss'],
  },
  {
    termino: 'Plano hiperbólico',
    cat: 'La métrica',
    def: 'Superficie infinita y homogénea de curvatura constante negativa (K=-1). No cabe sin arrugas en el espacio 3D; se representa con mapas como el disco de Poincaré.',
    rel: ['Disco de Poincaré', 'Pseudoesfera', 'Ángulo de paralelismo'],
  },
  {
    termino: 'Disco de Poincaré',
    cat: 'La métrica',
    def: 'Modelo conforme del plano hiperbólico dentro de un disco: el borde está en el infinito y las geodésicas son arcos perpendiculares al borde. Los ángulos se ven sin distorsión.',
    rel: ['Plano hiperbólico', 'Mapa conforme', 'Geodésica', 'Transformación de Möbius'],
  },
  {
    termino: 'Ángulo de paralelismo',
    cat: 'La métrica',
    def: 'En geometría hiperbólica, por un punto exterior a una recta pasan infinitas paralelas; este ángulo mide cuánto puede inclinarse una geodésica antes de cortar a otra.',
    rel: ['Plano hiperbólico'],
  },
  {
    termino: 'Transformación de Möbius',
    cat: 'La métrica',
    def: 'Aplicación z↦(az+b)/(cz+d) del plano complejo. Las que preservan el disco son justamente las isometrías (movimientos rígidos) del plano hiperbólico.',
    rel: ['Disco de Poincaré', 'Isometría'],
  },

  // ---------- Curvatura (Acto III) ----------
  {
    termino: 'Curvatura normal',
    cat: 'Curvatura',
    def: 'Curvatura de la curva que resulta de cortar la superficie con un plano que contiene a la normal. Depende de la dirección, según la fórmula de Euler.',
    formula: String.raw`\kappa(\varphi)=\kappa_1\cos^2\varphi+\kappa_2\sin^2\varphi`,
    rel: ['Curvaturas principales', 'Plano tangente'],
  },
  {
    termino: 'Curvaturas principales',
    cat: 'Curvatura',
    def: 'Los valores máximo (κ₁) y mínimo (κ₂) de la curvatura normal en un punto. Son extrínsecas: cambian al doblar la superficie.',
    rel: ['Direcciones principales', 'Curvatura de Gauss', 'Curvatura media'],
  },
  {
    termino: 'Direcciones principales',
    cat: 'Curvatura',
    def: 'Las dos direcciones perpendiculares en las que la curvatura normal alcanza sus valores extremos κ₁ y κ₂.',
    rel: ['Curvaturas principales'],
  },
  {
    termino: 'Curvatura de Gauss',
    cat: 'Curvatura',
    def: 'Producto de las curvaturas principales. Su signo clasifica el punto (elíptico, parabólico, hiperbólico). Es intrínseca: el Theorema Egregium.',
    formula: String.raw`\mathcal{K}=\kappa_1\,\kappa_2`,
    rel: ['Curvatura media', 'Theorema Egregium', 'Punto elíptico/parabólico/hiperbólico'],
  },
  {
    termino: 'Curvatura media',
    cat: 'Curvatura',
    def: 'Promedio de las curvaturas principales. Gobierna las superficies mínimas y las pompas de jabón. A diferencia de K, es extrínseca.',
    formula: String.raw`H=\tfrac12(\kappa_1+\kappa_2)`,
    rel: ['Curvaturas principales', 'Curvatura de Gauss'],
  },
  {
    termino: 'Punto elíptico/parabólico/hiperbólico',
    cat: 'Curvatura',
    def: 'Clasificación según el signo de K: elíptico (K>0, cúpula), parabólico (K=0, cilindro/plano) e hiperbólico (K<0, silla de montar).',
    rel: ['Curvatura de Gauss'],
  },
  {
    termino: 'Mapa esférico',
    cat: 'Curvatura',
    def: 'También «mapa de Gauss». Asigna a cada punto su normal unitaria, vista como punto de la esfera unidad. La curvatura de Gauss es el factor de ampliación de área de este mapa.',
    formula: String.raw`\mathcal{K}=\lim_{dA\to0}\frac{d\Omega}{dA}`,
    rel: ['Vector normal', 'Curvatura extrínseca'],
  },
  {
    termino: 'Curvatura extrínseca',
    cat: 'Curvatura',
    def: 'La que se mide mirando cómo se dobla la superficie dentro del espacio que la contiene (las κᵢ, el mapa esférico). Cambia al doblar.',
    rel: ['Curvatura intrínseca', 'Curvaturas principales'],
  },
  {
    termino: 'Curvatura intrínseca',
    cat: 'Curvatura',
    def: 'La que un habitante de la superficie puede medir sin salir de ella, solo con distancias y ángulos. La curvatura de Gauss es intrínseca.',
    rel: ['Curvatura extrínseca', 'Theorema Egregium', 'Holonomía'],
  },
  {
    termino: 'Theorema Egregium',
    cat: 'Curvatura',
    def: 'El «teorema extraordinario» de Gauss: la curvatura de Gauss no cambia al doblar la superficie sin estirarla. Es decir, K es intrínseca.',
    rel: ['Curvatura de Gauss', 'Isometría', 'Curvatura intrínseca'],
  },
  {
    termino: 'Operador de forma',
    cat: 'Curvatura',
    def: 'Aplicación lineal (shape operator, S) que mide cómo gira la normal al moverse por la superficie. Sus autovalores son las curvaturas principales y su determinante es K.',
    rel: ['Curvaturas principales', 'Mapa esférico'],
  },

  // ---------- Transporte paralelo (Acto IV) ----------
  {
    termino: 'Transporte paralelo',
    cat: 'Transporte paralelo',
    def: 'Mover un vector a lo largo de una curva sobre la superficie manteniéndolo «lo más constante posible»: derivada covariante nula. En el plano es trivial; en una superficie curva, recorrer un lazo lo devuelve girado.',
    formula: String.raw`\nabla_{\!\dot\gamma}\,\mathbf{v}=0`,
    rel: ['Holonomía', 'Derivada covariante', 'Geodésica'],
  },
  {
    termino: 'Derivada covariante',
    cat: 'Transporte paralelo',
    def: 'Versión intrínseca de la derivada de un campo de vectores que descuenta la parte que «se sale» de la superficie. Un vector se transporta paralelamente cuando su derivada covariante es cero.',
    rel: ['Transporte paralelo'],
  },
  {
    termino: 'Holonomía',
    cat: 'Transporte paralelo',
    def: 'Ángulo que ha girado un vector tras transportarlo paralelamente alrededor de un lazo cerrado. Es aditiva e igual a la curvatura total encerrada.',
    formula: String.raw`\text{holonomía}=\iint_{\mathcal{R}}\mathcal{K}\,dA`,
    rel: ['Transporte paralelo', 'Teorema de Gauss–Bonnet', 'Defecto angular'],
  },
  {
    termino: 'Triángulo geodésico',
    cat: 'Transporte paralelo',
    def: 'Triángulo cuyos lados son geodésicas. En una superficie curva, la suma de sus ángulos no es 180°; el exceso (o defecto) es igual a la curvatura total encerrada.',
    formula: String.raw`(\alpha+\beta+\gamma)-\pi=\iint\mathcal{K}\,dA`,
    rel: ['Holonomía', 'Teorema de Gauss–Bonnet'],
  },
  {
    termino: 'Defecto angular',
    cat: 'Transporte paralelo',
    def: 'Lo que le falta a un cono desplegado para cerrar los 360°. Toda la curvatura de un cono está concentrada en su vértice y vale exactamente este defecto.',
    formula: String.raw`2\pi(1-\cos\theta)`,
    rel: ['Holonomía'],
  },
  {
    termino: 'Teorema de Gauss–Bonnet',
    cat: 'Transporte paralelo',
    def: 'Une lo local con lo global: la curvatura total de una superficie cerrada solo depende de su topología (su número de asas), no de cómo esté deformada.',
    formula: String.raw`\iint_S \mathcal{K}\,dA = 2\pi\,\chi(S)`,
    rel: ['Holonomía', 'Curvatura de Gauss'],
  },
  {
    termino: 'Tensor de Riemann',
    cat: 'Transporte paralelo',
    def: 'Generalización de la holonomía a más dimensiones: mide el giro de un vector transportado alrededor de un lazo infinitesimal. Es la forma más general de la curvatura.',
    rel: ['Holonomía', 'Transporte paralelo'],
  },
  {
    termino: 'Ecuación de Jacobi',
    cat: 'Transporte paralelo',
    def: 'Describe cómo la curvatura actúa como una «fuerza» que acerca o separa geodésicas vecinas. En relatividad general es la desviación de las mareas gravitatorias.',
    rel: ['Transporte paralelo', 'Curvatura de Gauss'],
  },

  // ---------- Formas (Acto V) ----------
  {
    termino: '1-forma',
    cat: 'Formas',
    def: 'Máquina lineal que mide vectores. Se visualiza como un peine de láminas paralelas; su valor sobre un vector es el número (con signo) de láminas que atraviesa. La diferencial df es el ejemplo central.',
    formula: String.raw`\mathrm{d}f=\partial_x f\,\mathrm{d}x+\partial_y f\,\mathrm{d}y`,
    rel: ['Producto cuña', 'Derivada exterior'],
  },
  {
    termino: '2-forma',
    cat: 'Formas',
    def: 'Mide área orientada (y flujo): cuenta los «tubos» que un par de vectores enhebra. Se construye con el producto cuña de 1-formas. La 2-forma de Faraday reúne los campos eléctrico y magnético.',
    rel: ['Producto cuña', '1-forma'],
  },
  {
    termino: 'Producto cuña',
    cat: 'Formas',
    def: 'Operación antisimétrica (∧) que combina formas subiendo el grado: dx∧dy = −dy∧dx, dx∧dx = 0. Esa antisimetría es lo que produce áreas y determinantes.',
    formula: String.raw`\mathrm{d}x\wedge\mathrm{d}y=-\,\mathrm{d}y\wedge\mathrm{d}x`,
    rel: ['1-forma', '2-forma'],
  },
  {
    termino: 'Derivada exterior',
    cat: 'Formas',
    def: 'Única derivación d que sube el grado de una forma y unifica gradiente, rotacional y divergencia. Cumple d²=0, de donde salen rot(grad)=0 y div(rot)=0.',
    formula: String.raw`\mathrm{d}(\mathrm{d}\alpha)=0`,
    rel: ['Forma cerrada y exacta', 'Teorema de Stokes generalizado'],
  },
  {
    termino: 'Forma cerrada y exacta',
    cat: 'Formas',
    def: 'Una forma es cerrada si dω=0 y exacta si ω=dα para alguna α. Toda exacta es cerrada (por d²=0); cuándo vale el recíproco lo decide la topología (cohomología de De Rham).',
    rel: ['Derivada exterior'],
  },
  {
    termino: 'Teorema de Stokes generalizado',
    cat: 'Formas',
    def: 'Unifica los teoremas fundamental, de Green, de Stokes y de Gauss en uno: la integral de una forma en el borde es la integral de su derivada exterior en el interior.',
    formula: String.raw`\int_{\partial\mathcal{R}}\omega=\int_{\mathcal{R}}\mathrm{d}\omega`,
    rel: ['Derivada exterior'],
  },
];
