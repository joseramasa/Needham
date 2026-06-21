export type Categoria =
  | 'Fundamentos'
  | 'La métrica'
  | 'Curvatura'
  | 'Transporte paralelo'
  | 'Formas'
  | 'Cuántica'
  | 'Grupos de Lie'
  | 'Fibrados y gauge';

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
  'Cuántica',
  'Grupos de Lie',
  'Fibrados y gauge',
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

  // ---------- Añadidos (segunda tanda de visualizaciones) ----------
  {
    termino: 'Teorema de Girard',
    cat: 'Fundamentos',
    def: 'En la esfera unidad, el área de un triángulo geodésico es igual a su exceso angular: lo que sus tres ángulos suman por encima de 180°.',
    formula: String.raw`\text{área} = (\alpha+\beta+\gamma)-\pi`,
    rel: ['Exceso angular', 'Triángulo geodésico', 'Círculo máximo'],
  },
  {
    termino: 'Círculo máximo',
    cat: 'Fundamentos',
    def: 'Intersección de la esfera con un plano que pasa por su centro. Es la geodésica (la «recta» intrínseca) de la esfera.',
    rel: ['Geodésica', 'Triángulo geodésico'],
  },
  {
    termino: 'Tractrix',
    cat: 'La métrica',
    def: 'Curva del «perro tirado por la correa»: el segmento tangente desde cualquiera de sus puntos hasta el eje tiene siempre la misma longitud. Al girarla en torno a su asíntota genera la pseudoesfera.',
    formula: String.raw`(\operatorname{sech} u,\; u-\tanh u)`,
    rel: ['Pseudoesfera', 'Plano hiperbólico'],
  },
  {
    termino: 'Gauss–Bonnet global',
    cat: 'Curvatura',
    def: 'La curvatura total de una superficie cerrada no depende de su forma, solo de su topología (número de asas). En el toro, la parte exterior (K>0) cancela la interior (K<0): total cero.',
    formula: String.raw`\oint_S \mathcal{K}\,\mathrm{d}A = 2\pi\,\chi(S)`,
    rel: ['Característica de Euler', 'Curvatura de Gauss', 'Teorema de Gauss–Bonnet'],
  },
  {
    termino: 'Característica de Euler',
    cat: 'Curvatura',
    def: 'Invariante topológico de una superficie cerrada: χ=2 para la esfera, χ=0 para el toro, χ=2−2g con g asas. Liga la curvatura total con la topología.',
    formula: String.raw`\chi = 2 - 2g`,
    rel: ['Gauss–Bonnet global', 'Teorema de Poincaré–Hopf'],
  },
  {
    termino: 'Teorema de Poincaré–Hopf',
    cat: 'Curvatura',
    def: 'La suma de los índices de los ceros de cualquier campo de vectores tangente a una superficie cerrada es su característica de Euler. Por eso la esfera (χ=2) no se puede «peinar» sin remolinos y el toro (χ=0) sí.',
    formula: String.raw`\sum_i \operatorname{ind}(p_i) = \chi(S)`,
    rel: ['Característica de Euler', 'Índice de un campo vectorial', 'Gauss–Bonnet global'],
  },
  {
    termino: 'Índice de un campo vectorial',
    cat: 'Curvatura',
    def: 'Número entero que mide cuántas vueltas da un campo de vectores alrededor de uno de sus ceros (singularidad). Un manantial o sumidero tiene índice +1; una silla, −1.',
    rel: ['Teorema de Poincaré–Hopf'],
  },
  {
    termino: 'Desviación geodésica',
    cat: 'Transporte paralelo',
    def: 'Dos geodésicas que arrancan paralelas se acercan o se alejan según el signo de la curvatura. La aceleración relativa de su separación es proporcional a la curvatura: la curvatura como «fuerza» entre geodésicas vecinas.',
    formula: String.raw`\frac{\mathrm{d}^2\xi}{\mathrm{d}s^2} = -\,\mathcal{K}\,\xi`,
    rel: ['Ecuación de Jacobi', 'Mareas gravitatorias', 'Geodésica'],
  },
  {
    termino: 'Mareas gravitatorias',
    cat: 'Transporte paralelo',
    def: 'En relatividad general, el estiramiento y la compresión de cuerpos en caída libre por la desviación de geodésicas vecinas en el espaciotiempo curvo. No es una fuerza: es geometría (la ecuación de Jacobi con el tensor de Riemann).',
    rel: ['Desviación geodésica', 'Ecuación de Jacobi', 'Tensor de Riemann'],
  },
  {
    termino: 'Área orientada',
    cat: 'Formas',
    def: 'Área de un paralelogramo con un signo que codifica la orientación del par de vectores que lo generan (positiva si u→v gira en sentido antihorario). Es el valor de la 2-forma dx∧dy sobre el par, y coincide con el determinante.',
    formula: String.raw`u \wedge v = u_x v_y - u_y v_x = \det[\,u\;\, v\,]`,
    rel: ['Producto cuña', '2-forma'],
  },

  // ---------- Tercera tanda: conexión, RG, Hodge ----------
  {
    termino: 'Símbolos de Christoffel',
    cat: 'Transporte paralelo',
    def: 'Las componentes de la conexión en un sistema de coordenadas: dicen cómo giran los vectores de la base al desplazarse, y por tanto cómo calcular la derivada covariante. No forman un tensor (dependen de las coordenadas).',
    formula: String.raw`\Gamma^{k}_{ij}`,
    rel: ['Derivada covariante', 'Conexión', 'Geodésica'],
  },
  {
    termino: 'Conexión',
    cat: 'Transporte paralelo',
    def: 'La regla que define qué significa «paralelo» sobre una superficie curva: cómo comparar vectores en puntos distintos. Se concreta en la derivada covariante y los símbolos de Christoffel; el transporte paralelo es su caso ∇V=0.',
    formula: String.raw`\nabla V = 0`,
    rel: ['Símbolos de Christoffel', 'Derivada covariante', 'Transporte paralelo'],
  },
  {
    termino: 'Principio de equivalencia',
    cat: 'Transporte paralelo',
    def: 'Localmente, la gravedad es indistinguible de la aceleración: en caída libre no se siente ninguna fuerza. De ahí Einstein concluye que la gravedad no es una fuerza sino curvatura, y que los cuerpos en caída libre siguen geodésicas.',
    rel: ['Geodésica', 'Ecuación de campo de Einstein', 'Desviación geodésica'],
  },
  {
    termino: 'Ecuación de campo de Einstein',
    cat: 'Transporte paralelo',
    def: 'La ley de la relatividad general: la curvatura del espaciotiempo (lado geométrico) está determinada por la materia y la energía que contiene (lado físico).',
    formula: String.raw`G_{\mu\nu} = R_{\mu\nu} - \tfrac{1}{2} R\, g_{\mu\nu} = 8\pi\, T_{\mu\nu}`,
    rel: ['Principio de equivalencia', 'Desviación geodésica', 'Tensor de Riemann'],
  },
  {
    termino: 'Operador de Hodge',
    cat: 'Formas',
    def: 'Operador ⋆ que lleva una p-forma a la (n−p)-forma complementaria; necesita una métrica. En el plano gira el peine de una 1-forma 90° (su perpendicular) y cumple ⋆⋆=−1 sobre 1-formas. Es la pieza que cierra las ecuaciones de Maxwell (d⋆F=J).',
    formula: String.raw`\star:\Omega^p\to\Omega^{\,n-p},\quad \star\mathrm{d}x=\mathrm{d}y`,
    rel: ['Forma de volumen', '1-forma', 'Producto cuña'],
  },
  {
    termino: 'Forma de volumen',
    cat: 'Formas',
    def: 'n-forma que mide el tamaño orientado del espacio; es el Hodge dual de la función constante 1. Requiere métrica y orientación.',
    formula: String.raw`\star 1 = \mathrm{d}x^1\wedge\cdots\wedge\mathrm{d}x^n`,
    rel: ['Operador de Hodge', 'Producto cuña'],
  },

  // ---------- Cuarta tanda: corchete de Lie y curvatura de Riemann ----------
  {
    termino: 'Flujo de un campo vectorial',
    cat: 'Transporte paralelo',
    def: 'El movimiento que arrastra cada punto a lo largo de las curvas tangentes a un campo de vectores. Seguir un flujo durante un tiempo es «dejarse llevar» por el campo.',
    rel: ['Derivada de Lie', 'Corchete de Lie'],
  },
  {
    termino: 'Corchete de Lie',
    cat: 'Transporte paralelo',
    def: 'También derivada de Lie. Mide el fallo en cerrar el paralelogramo de dos flujos: seguir u y luego v no lleva al mismo sitio que v y luego u; el hueco es [u,v]. Equivale a cómo cambia un campo arrastrado por el flujo de otro. Es nulo si los flujos conmutan.',
    formula: String.raw`[\mathbf{u},\mathbf{v}]=\mathcal{L}_{\mathbf{u}}\mathbf{v}=(\mathbf{u}\cdot\nabla)\mathbf{v}-(\mathbf{v}\cdot\nabla)\mathbf{u}`,
    rel: ['Flujo de un campo vectorial', 'Tensor de Riemann', 'Derivada covariante'],
  },
  {
    termino: 'Derivada de Lie',
    cat: 'Transporte paralelo',
    def: 'Tasa de cambio de un campo (de vectores, formas o tensores) al ser arrastrado por el flujo de otro campo. Sobre campos de vectores coincide con el corchete de Lie [u,v].',
    formula: String.raw`\mathcal{L}_{\mathbf{u}}\mathbf{v}=[\mathbf{u},\mathbf{v}]`,
    rel: ['Corchete de Lie', 'Flujo de un campo vectorial'],
  },
  {
    termino: 'Tensor de Ricci',
    cat: 'Transporte paralelo',
    def: 'Promedio del tensor de Riemann sobre las direcciones: resume cuánto se contrae el volumen de un haz de geodésicas. Es el lado geométrico de la ecuación de campo de Einstein.',
    formula: String.raw`R_{\mu\nu}`,
    rel: ['Tensor de Riemann', 'Ecuación de campo de Einstein', 'Desviación geodésica'],
  },
  {
    termino: 'Circulación',
    cat: 'Formas',
    def: 'Integral de una 1-forma a lo largo de un lazo cerrado. Para la 1-forma ángulo vale 2π por cada vuelta que el lazo da alrededor del origen y 0 si no lo rodea: detecta los agujeros del dominio. Si la forma fuera exacta, toda circulación sería nula.',
    formula: String.raw`\oint_{\gamma}\omega = 2\pi\,n(\gamma,0)`,
    rel: ['Cohomología de De Rham', 'Forma cerrada y exacta', 'Teorema de Stokes generalizado'],
  },
  {
    termino: 'Cohomología de De Rham',
    cat: 'Formas',
    def: 'Mide cuántas formas cerradas de un dominio no son exactas; depende solo de la topología (los «agujeros»), no de la métrica. En el plano agujereado, el primer grupo es ℝ, generado por la 1-forma ángulo.',
    formula: String.raw`H^k_{\mathrm{dR}} = \frac{\ker \mathrm{d}}{\operatorname{im} \mathrm{d}}`,
    rel: ['Circulación', 'Forma cerrada y exacta', 'Derivada exterior'],
  },

  // ---------- Quinta tanda: Möbius/semiplano, Clairaut/Umlaufsatz, tensores/Cartan ----------
  {
    termino: 'Semiplano de Poincaré',
    cat: 'La métrica',
    def: 'Modelo conforme del plano hiperbólico sobre el semiplano superior {Im z > 0}. El eje real es el borde, infinitamente lejos; las geodésicas son rectas verticales y semicircunferencias centradas en el eje real.',
    formula: String.raw`\mathrm{d}s = \frac{|\mathrm{d}z|}{y}`,
    rel: ['Disco de Poincaré', 'Plano hiperbólico', 'Geodésica', 'Principio de Fermat'],
  },
  {
    termino: 'Principio de Fermat',
    cat: 'La métrica',
    def: 'La luz toma el camino de tiempo mínimo; al cruzar capas de índice distinto se refracta según la ley de Snell (n·sinθ constante). En un medio con n(y)=1/y los rayos trazan exactamente las geodésicas del semiplano de Poincaré.',
    formula: String.raw`n\,\sin\theta = \text{cte}`,
    rel: ['Semiplano de Poincaré', 'Geodésica'],
  },
  {
    termino: 'Teorema de Clairaut',
    cat: 'Curvatura',
    def: 'En una superficie de revolución, a lo largo de toda geodésica el producto de la distancia al eje por el seno del ángulo con el meridiano es constante. Obliga a la geodésica a oscilar entre paralelos límite. Su análogo plano es la 2ª ley de Kepler.',
    formula: String.raw`r\,\sin\psi = \text{const}`,
    rel: ['Geodésica', 'Curvatura de Gauss'],
  },
  {
    termino: 'Umlaufsatz',
    cat: 'Curvatura',
    def: 'Teorema del índice de la tangente (Hopf): la curvatura total de cualquier curva cerrada simple del plano es 2π; el vector tangente da exactamente una vuelta. Es la primera prueba/semilla del teorema de Gauss–Bonnet.',
    formula: String.raw`\oint_C \kappa\,\mathrm{d}s = 2\pi`,
    rel: ['Curvatura de una curva', 'Teorema de Gauss–Bonnet'],
  },
  {
    termino: 'Tensor',
    cat: 'Formas',
    def: 'Máquina multilineal que come vectores y 1-formas y devuelve un número, de forma independiente de las coordenadas. Se clasifica por su valencia.',
    rel: ['Valencia', 'Tensor métrico', '1-forma'],
  },
  {
    termino: 'Valencia',
    cat: 'Formas',
    def: 'El par (p,q) que dice cuántas 1-formas y cuántos vectores acepta un tensor: un vector es (1,0), una 1-forma (0,1), la métrica (0,2).',
    rel: ['Tensor', 'Tensor métrico'],
  },
  {
    termino: 'Tensor métrico',
    cat: 'Formas',
    def: 'Tensor (0,2) que da el producto escalar g(v,w)=v·w; convierte un vector en 1-forma (bajar índice) y su inverso hace lo contrario (subir índice).',
    formula: String.raw`v_i = g_{ij}\,v^j, \quad v^i = g^{ij}\,v_j`,
    rel: ['Métrica', 'Tensor', 'Valencia', 'Operador de Hodge'],
  },
  {
    termino: 'Referencias móviles de Cartan',
    cat: 'Formas',
    def: 'Método que ata un marco ortonormal a cada punto y describe la geometría por cómo gira el marco, codificado en las formas de conexión y las ecuaciones estructurales.',
    formula: String.raw`\mathrm{d}\theta^i = -\,\omega^i{}_j \wedge \theta^j`,
    rel: ['Forma de conexión', 'Conexión', 'Holonomía'],
  },
  {
    termino: 'Forma de conexión',
    cat: 'Formas',
    def: '1-formas ω^i_j que miden la rotación infinitesimal del marco móvil; satisfacen las ecuaciones estructurales de Cartan, y su derivada exterior da la curvatura.',
    formula: String.raw`\Omega = \mathrm{d}\omega + \omega \wedge \omega`,
    rel: ['Referencias móviles de Cartan', 'Conexión', 'Derivada exterior'],
  },

  // ---------- Acto VI: de la geometría a la cuántica ----------
  {
    termino: 'Cúbit',
    cat: 'Cuántica',
    def: 'La unidad de información cuántica: una superposición de dos estados base. Su espacio de estados (salvo fase global) es una esfera — la esfera de Bloch.',
    formula: String.raw`|\psi\rangle = \cos\tfrac{\theta}{2}\,|0\rangle + e^{i\varphi}\sin\tfrac{\theta}{2}\,|1\rangle`,
    rel: ['Esfera de Bloch', 'Espinor'],
  },
  {
    termino: 'Esfera de Bloch',
    cat: 'Cuántica',
    def: 'Representación geométrica del estado de un cúbit como punto de una esfera. Es la esfera de Riemann del cap. 4: la estereográfica ξ=e^{iφ}tan(θ/2) identifica el estado con un número complejo. Las puertas cuánticas son rotaciones.',
    formula: String.raw`\xi = e^{i\varphi}\tan\tfrac{\theta}{2}`,
    rel: ['Cúbit', 'Proyección estereográfica', 'Fase de Berry'],
  },
  {
    termino: 'Fase de Berry',
    cat: 'Cuántica',
    def: 'Fase geométrica que adquiere un estado transportado adiabáticamente por un lazo cerrado. Para un espín, vale menos la mitad del ángulo sólido encerrado en la esfera de Bloch: es literalmente la holonomía del Acto IV.',
    formula: String.raw`\gamma = -\tfrac12\,\Omega`,
    rel: ['Esfera de Bloch', 'Holonomía', 'Ángulo sólido'],
  },
  {
    termino: 'Ángulo sólido',
    cat: 'Cuántica',
    def: 'Área de la región que un lazo encierra sobre la esfera unidad (en estereorradianes). Mide la holonomía esférica y la fase de Berry.',
    rel: ['Fase de Berry', 'Holonomía'],
  },
  {
    termino: 'Espinor',
    cat: 'Cuántica',
    def: 'Objeto que, a diferencia de un vector, cambia de signo al girar 2π y solo vuelve a su estado tras girar 4π. Los estados de espín ½ son espinores; el «truco del cinturón» lo hace visible.',
    rel: ['SU(2) y SO(3)', 'Cúbit'],
  },
  {
    termino: 'SU(2) y SO(3)',
    cat: 'Cuántica',
    def: 'El grupo SU(2) de los espinores cubre DOS veces al grupo SO(3) de las rotaciones del espacio: cada rotación corresponde a dos elementos (±U). Por eso una rotación de 2π actúa como −1 sobre un espinor.',
    formula: String.raw`U = \cos\tfrac{\alpha}{2}\,I - i\sin\tfrac{\alpha}{2}\,(\mathbf{n}\cdot\boldsymbol{\sigma})`,
    rel: ['Espinor', 'Fibración de Hopf'],
  },
  {
    termino: 'Fibración de Hopf',
    cat: 'Cuántica',
    def: 'La aplicación S³→S² cuyas fibras son círculos: el espacio de estados del cúbit. Proyectadas a ℝ³, las fibras son círculos enlazados sobre toros anidados. La base es la esfera de Bloch; la fibra, la fase global.',
    formula: String.raw`S^3 \to S^2`,
    rel: ['Esfera de Bloch', 'SU(2) y SO(3)'],
  },
  {
    termino: 'Precesión de Larmor',
    cat: 'Cuántica',
    def: 'Un espín en un campo magnético no se alinea: su vector de Bloch gira (precesa) alrededor del campo a frecuencia constante, como una peonza. La ecuación es la del giroscopio.',
    formula: String.raw`\frac{\mathrm{d}\mathbf{S}}{\mathrm{d}t} = \gamma\,\mathbf{B}\times\mathbf{S}`,
    rel: ['Esfera de Bloch', 'Oscilaciones de Rabi'],
  },
  {
    termino: 'Oscilaciones de Rabi',
    cat: 'Cuántica',
    def: 'Cuando un campo oscilante entra en resonancia con la frecuencia de precesión, el espín espiralea de un polo al otro de la esfera de Bloch y vuelve. Es el mecanismo de toda puerta cuántica y de la resonancia magnética.',
    rel: ['Precesión de Larmor', 'Esfera de Bloch'],
  },
  {
    termino: 'Entrelazamiento',
    cat: 'Cuántica',
    def: 'Correlación cuántica entre partes de un sistema que no se reduce a estados individuales. Si dos cúbits están entrelazados, el estado conjunto es puro pero cada uno por separado es mixto: su flecha de Bloch se encoge hacia el centro.',
    rel: ['Estado de Bell', 'Concurrencia', 'Cúbit'],
  },
  {
    termino: 'Estado de Bell',
    cat: 'Cuántica',
    def: 'Estado de dos cúbits máximamente entrelazado, p. ej. (|00⟩+|11⟩)/√2. Cada cúbit individual está en el estado máximamente mixto (centro de su esfera de Bloch).',
    rel: ['Entrelazamiento', 'Concurrencia'],
  },
  {
    termino: 'Concurrencia',
    cat: 'Cuántica',
    def: 'Medida del entrelazamiento de dos cúbits: 0 si son separables, 1 si están máximamente entrelazados. Para cos η|00⟩+sin η|11⟩ vale sin 2η.',
    formula: String.raw`C = \sin 2\eta`,
    rel: ['Entrelazamiento', 'Estado de Bell'],
  },
  {
    termino: 'Grupo de trenzas',
    cat: 'Cuántica',
    def: 'En 2D, los caminos que intercambian partículas idénticas forman el grupo de trenzas, no conmutativo: el orden de los cruces importa. Sus generadores σ_i cumplen la relación de Yang–Baxter.',
    formula: String.raw`\sigma_i\sigma_{i+1}\sigma_i = \sigma_{i+1}\sigma_i\sigma_{i+1}`,
    rel: ['Anión', 'Espinor'],
  },
  {
    termino: 'Anión',
    cat: 'Cuántica',
    def: 'Partícula de 2D que no es bosón ni fermión: al trenzar dos de ellas, el estado adquiere una fase (o una matriz) arbitraria. Recuerda su historia de trenzado; base de la computación cuántica topológica.',
    rel: ['Grupo de trenzas', 'Espinor'],
  },

  // ---------- Acto VII: grupos de Lie ----------
  {
    termino: 'Grupo de Lie',
    cat: 'Grupos de Lie',
    def: 'Grupo de simetrías continuas que además es una superficie suave (variedad): rotaciones SO(3), SU(2), el grupo de Lorentz... Combinar simetrías y derivarlas son operaciones compatibles.',
    rel: ['Álgebra de Lie', 'Mapa exponencial', 'Grupo de Lorentz'],
  },
  {
    termino: 'Álgebra de Lie',
    cat: 'Grupos de Lie',
    def: 'El espacio tangente al grupo en la identidad: sus «generadores» (velocidades de simetría). Su estructura la fija el corchete de Lie [X,Y]; el mapa exponencial la devuelve al grupo.',
    formula: String.raw`[X,Y] = XY - YX`,
    rel: ['Grupo de Lie', 'Mapa exponencial', 'Corchete de Lie'],
  },
  {
    termino: 'Mapa exponencial',
    cat: 'Grupos de Lie',
    def: 'Lleva un generador X del álgebra a un subgrupo uniparamétrico exp(tX) del grupo: la curva de simetrías que X genera. Para una rotación da un giro; para un boost, una rotación hiperbólica.',
    formula: String.raw`\exp(tX) = \sum_{n\ge 0} \frac{(tX)^n}{n!}`,
    rel: ['Álgebra de Lie', 'Grupo de Lie', 'Rapidez'],
  },
  {
    termino: 'Grupo de Lorentz',
    cat: 'Grupos de Lie',
    def: 'Las simetrías del espaciotiempo de Minkowski: rotaciones y boosts que preservan el intervalo y el cono de luz. Su cobertura doble es SL(2,ℂ), como SU(2) lo es de SO(3).',
    rel: ['Rapidez', 'Esfera celeste', 'Ecuación de campo de Einstein'],
  },
  {
    termino: 'Rapidez',
    cat: 'Grupos de Lie',
    def: 'El «ángulo hiperbólico» de un boost de Lorentz: tanh φ = v/c. A diferencia de las velocidades, las rapideces se SUMAN, y el boost es una rotación hiperbólica del diagrama de Minkowski.',
    formula: String.raw`\tanh\varphi = v/c`,
    rel: ['Grupo de Lorentz', 'Mapa exponencial'],
  },
  {
    termino: 'Esfera celeste',
    cat: 'Grupos de Lie',
    def: 'El cielo de un observador, visto como esfera de Riemann. Un boost de Lorentz actúa sobre ella como una transformación de Möbius: las estrellas se agolpan hacia la dirección del movimiento (aberración). SL(2,ℂ) → Möbius.',
    rel: ['Grupo de Lorentz', 'Transformación de Möbius', 'Esfera de Bloch'],
  },

  // ---------- Acto VIII: fibrados y gauge ----------
  {
    termino: 'Variedad de grupo',
    cat: 'Fibrados y gauge',
    def: 'Un grupo de Lie es también un espacio curvo. SU(2) es la 3-esfera S³; SO(3) es la bola de radio π con los puntos antípodas del borde identificados; U(1) es el círculo. La forma del grupo codifica su topología.',
    rel: ['Grupo de Lie', 'Grupo fundamental', 'Fibración de Hopf'],
  },
  {
    termino: 'Grupo fundamental',
    cat: 'Fibrados y gauge',
    def: 'π₁: clasifica los lazos de un espacio según si se pueden contraer a un punto. Para SO(3) es ℤ₂: un giro de 2π es un lazo no contráctil, pero 4π sí — exactamente el truco del cinturón y el espinor.',
    formula: String.raw`\pi_1(\mathrm{SO}(3)) = \mathbb{Z}_2`,
    rel: ['Variedad de grupo', 'Espinor'],
  },
  {
    termino: 'Fibrado',
    cat: 'Fibrados y gauge',
    def: 'Un espacio que pega una «fibra» (otro espacio) sobre cada punto de una base. Localmente es un producto base×fibra; globalmente puede tener torsión. La fibra de un fibrado principal es un grupo de Lie.',
    rel: ['Fibrado trivial y no trivial', 'Conexión gauge', 'Fibración de Hopf'],
  },
  {
    termino: 'Fibrado trivial y no trivial',
    cat: 'Fibrados y gauge',
    def: 'Trivial = producto global, como el cilindro (base círculo × fibra segmento). No trivial = retorcido, como la banda de Möbius: no admite una sección global no nula. La torsión es topología.',
    rel: ['Fibrado', 'Sección'],
  },
  {
    termino: 'Sección',
    cat: 'Fibrados y gauge',
    def: 'Una elección continua de un punto de la fibra sobre cada punto de la base (un «campo»). En un fibrado no trivial puede no existir una sección global no nula (Möbius, bola peluda).',
    rel: ['Fibrado', 'Fibrado trivial y no trivial'],
  },
  {
    termino: 'Conexión gauge',
    cat: 'Fibrados y gauge',
    def: 'Una regla de transporte paralelo dentro de las fibras: cómo «alinear» fibras vecinas al moverse por la base. En física es el potencial gauge (p. ej. el potencial electromagnético A). Su curvatura F=dA+A∧A es el campo de fuerzas.',
    formula: String.raw`F = \mathrm{d}A + A\wedge A`,
    rel: ['Conexión', 'Holonomía', 'Efecto Aharonov–Bohm'],
  },
  {
    termino: 'Efecto Aharonov–Bohm',
    cat: 'Fibrados y gauge',
    def: 'La fase de un electrón que rodea un solenoide cambia según el flujo magnético encerrado, aunque el campo sea nulo en su camino. Es la holonomía de la conexión gauge: ∮A = flujo. Misma matemática que el campo vórtice (De Rham) y la fase de Berry.',
    formula: String.raw`\Delta\phi = \oint A = \Phi`,
    rel: ['Conexión gauge', 'Holonomía', 'Circulación', 'Fase de Berry'],
  },
];
