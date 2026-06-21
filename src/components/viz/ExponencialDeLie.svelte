<script>
  // El MAPA EXPONENCIAL exp(tX) lleva un generador X del álgebra de Lie a un
  // subgrupo uniparamétrico del grupo. En 2D, X = a·J + b·K con
  //   J = [[0,−1],[1,0]]  (generador de ROTACIÓN)
  //   K = [[0, 1],[1,0]]  (generador de BOOST de Lorentz)
  // Como J² = −I, K² = +I y JK + KJ = 0, resulta X² = (b²−a²)·I = μ²·I.
  // No hace falta exponenciar matrices numéricamente: hay forma cerrada.
  //   μ²<0 (a²>b², rotación):  exp(tX) = cos(ωt)·I + (sin(ωt)/ω)·X,  ω=√(a²−b²)
  //   μ²>0 (a²<b², boost):     exp(tX) = cosh(μt)·I + (sinh(μt)/μ)·X, μ=√(b²−a²)
  //   μ²=0 (a²=b²):            exp(tX) = I + t·X
  // La órbita {exp(tX)·p₀} es círculo/elipse · recta · hipérbola → la misma
  // trichotomía elíptico / parabólico / hiperbólico de toda la obra.

  import { autoMotion } from '../../lib/motion';

  const S = 420;
  const CX = S / 2,
    CY = S / 2;
  const SC = 64; // px por unidad
  const T = Math.PI; // semirango del parámetro t (un giro completo si ω=1)

  let lam = $state(0.0); // ángulo de mezcla λ ∈ [0, π/2]:  a=cos λ, b=sin λ
  let tAnim = $state(0); // parámetro t del flujo (animado o arrastrado)
  let playing = $state(autoMotion());
  let p0 = $state([1.4, 0.45]); // punto inicial (arrastrable)
  let dragging = $state(false);

  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  const a = $derived(Math.cos(lam));
  const b = $derived(Math.sin(lam));
  const mu2 = $derived(b * b - a * a); // μ² = b² − a²
  const EPS = 1e-4;

  // tipo de generador / órbita
  const tipo = $derived(mu2 < -EPS ? 'elip' : mu2 > EPS ? 'hip' : 'par');
  const tipoTxt = $derived(
    tipo === 'elip' ? 'Elíptico' : tipo === 'hip' ? 'Hiperbólico' : 'Parabólico',
  );
  const orbitaTxt = $derived(
    tipo === 'elip' ? 'círculo / elipse' : tipo === 'hip' ? 'hipérbola' : 'recta',
  );
  const rate = $derived(Math.sqrt(Math.abs(mu2)) || 0); // ω o μ

  // exp(tX) = c·I + s·X, con X = [[0, b−a],[a+b, 0]]
  function expApply(t, p) {
    const x01 = b - a,
      x10 = a + b;
    let c, s;
    if (mu2 < -EPS) {
      const w = Math.sqrt(-mu2);
      c = Math.cos(w * t);
      s = Math.sin(w * t) / w;
    } else if (mu2 > EPS) {
      const m = Math.sqrt(mu2);
      c = Math.cosh(m * t);
      s = Math.sinh(m * t) / m;
    } else {
      c = 1;
      s = t;
    }
    return [c * p[0] + s * x01 * p[1], s * x10 * p[0] + c * p[1]];
  }

  // órbita {exp(tX)·p₀ : t ∈ [−T, T]} como polilínea
  const orbita = $derived.by(() => {
    const N = 240;
    const out = [];
    for (let i = 0; i <= N; i++) {
      const t = -T + (2 * T * i) / N;
      out.push(expApply(t, p0));
    }
    return out;
  });
  function poly(path) {
    return path.map((p, i) => `${i ? 'L' : 'M'}${toPx(p).join(' ')}`).join(' ');
  }
  const orbitaPath = $derived(poly(orbita));

  // punto que avanza por la órbita
  const movPt = $derived(expApply(tAnim, p0));

  // campo vectorial del generador  X·p = ((b−a)·p_y, (a+b)·p_x)
  function genVec(px, py) {
    return [(b - a) * py, (a + b) * px];
  }
  const arrows = $derived.by(() => {
    const out = [];
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const p = [i * 0.85, j * 0.85];
        const w = genVec(p[0], p[1]);
        const m = Math.hypot(w[0], w[1]) || 1;
        const len = 0.26;
        const tip = [p[0] + (w[0] / m) * len, p[1] + (w[1] / m) * len];
        out.push({ a: toPx(p), b: toPx(tip) });
      }
    return out;
  });

  // rejilla y ejes de fondo
  const grid = $derived.by(() => {
    const out = [];
    for (let k = -3; k <= 3; k++) {
      out.push({ a: toPx([k, -3.2]), b: toPx([k, 3.2]) });
      out.push({ a: toPx([-3.2, k]), b: toPx([3.2, k]) });
    }
    return out;
  });

  // animación de t (gateada por autoMotion / botón)
  $effect(() => {
    if (!playing) return;
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let nt = tAnim + dt * 0.55;
      if (nt > T) nt -= 2 * T;
      tAnim = nt;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  });

  function preset(kind) {
    if (kind === 'rot') lam = 0;
    else if (kind === 'boost') lam = Math.PI / 2;
    else lam = Math.PI / 4; // mezcla a partes iguales → caso parabólico
  }

  // interacción
  let svgEl;
  function pointer(e) {
    const r = svgEl.getBoundingClientRect();
    return fromPx(((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S);
  }
  function move(e) {
    if (!dragging) return;
    e.preventDefault();
    const p = pointer(e);
    p0 = [Math.max(-2.9, Math.min(2.9, p[0])), Math.max(-2.9, Math.min(2.9, p[1]))];
  }

  const ORB = 'var(--brass)';
  const GEN = '#5fb6d6'; // --geo
  const MOV = '#ff7a59'; // --vec
</script>

<div class="viz">
  <svg
    bind:this={svgEl}
    viewBox={`0 0 ${S} ${S}`}
    class="board"
    onpointermove={move}
    onpointerup={() => (dragging = false)}
    onpointerleave={() => (dragging = false)}
    role="application"
    aria-label="Mapa exponencial exp(tX): del álgebra de Lie al grupo"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <defs>
      <marker id="exp-gen" markerWidth="8" markerHeight="8" refX="5.5" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill={GEN} />
      </marker>
    </defs>

    <!-- rejilla -->
    {#each grid as ln}
      <line x1={ln.a[0]} y1={ln.a[1]} x2={ln.b[0]} y2={ln.b[1]} stroke="#262138" stroke-width="1" />
    {/each}
    <!-- ejes -->
    <line x1={toPx([-3.2, 0])[0]} y1={CY} x2={toPx([3.2, 0])[0]} y2={CY} stroke="#3a3553" stroke-width="1.6" />
    <line x1={CX} y1={toPx([0, -3.2])[1]} x2={CX} y2={toPx([0, 3.2])[1]} stroke="#3a3553" stroke-width="1.6" />

    <!-- campo vectorial del generador X·p -->
    {#each arrows as ar}
      <line x1={ar.a[0]} y1={ar.a[1]} x2={ar.b[0]} y2={ar.b[1]} stroke={GEN} stroke-width="1.4" stroke-opacity="0.55" marker-end="url(#exp-gen)" />
    {/each}

    <!-- órbita exp(tX)·p₀ -->
    <path d={orbitaPath} fill="none" stroke={ORB} stroke-width="3" stroke-linecap="round" />

    <!-- punto inicial p₀ (arrastrable) -->
    <circle
      cx={toPx(p0)[0]}
      cy={toPx(p0)[1]}
      r="8"
      fill="#ece7df"
      stroke="#0d0b14"
      stroke-width="2"
      style="cursor:grab"
      onpointerdown={() => (dragging = true)}
    />
    <!-- punto que avanza por la órbita -->
    <circle cx={toPx(movPt)[0]} cy={toPx(movPt)[1]} r="6.5" fill={MOV} stroke="#0d0b14" stroke-width="1.6" />
  </svg>

  <div class="readout">
    <div class="metric">
      <span class="label">a = cos λ (rotación J)</span>
      <span class="val">{a.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">b = sin λ (boost K)</span>
      <span class="val">{b.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">Generador (a² vs b²)</span>
      <span class="val" style="font-size:1.1rem">{tipoTxt}</span>
    </div>
    <div class="metric hl">
      <span class="label">Órbita exp(tX)·p₀</span>
      <span class="val" style="font-size:1.1rem">{orbitaTxt}</span>
    </div>
  </div>

  <div class="controls">
    <span class="presets">
      <button class:active={tipo === 'elip' && lam < 1e-6} onclick={() => preset('rot')}>Rotación (J)</button>
      <button class:active={Math.abs(lam - Math.PI / 4) < 1e-6} onclick={() => preset('mix')}>Mezcla</button>
      <button class:active={tipo === 'hip' && Math.abs(lam - Math.PI / 2) < 1e-6} onclick={() => preset('boost')}>Boost (K)</button>
    </span>
    <label>
      Mezcla λ
      <input type="range" min="0" max={Math.PI / 2} step="0.01" bind:value={lam} />
    </label>
    <label>
      Parámetro t
      <input type="range" min={-T} max={T} step="0.01" bind:value={tAnim} oninput={() => (playing = false)} />
    </label>
    <button class:active={playing} onclick={() => (playing = !playing)}>
      {playing ? '❙❙ Pausa' : '▶ Animar t'}
    </button>
  </div>

  <p class="caption">
    El <strong>álgebra de Lie</strong> son los <strong>generadores</strong>: aquí
    <strong>X = a·J + b·K</strong>, mezcla de rotación
    (<span style="color:var(--geo)">J</span>) y boost de Lorentz
    (<span style="color:var(--geo)">K</span>). El <strong>mapa exponencial</strong>
    <strong>exp(tX)</strong> los <em>despliega</em> en un
    <strong>subgrupo uniparamétrico</strong> del grupo. Como X² = (b²−a²)·I, la
    exponencial tiene forma cerrada y la <span style="color:var(--brass)">órbita</span>
    {'{'}exp(tX)·p₀{'}'} es siempre tangente al <span style="color:var(--geo)">campo
    del generador</span> X·p. Domina la <strong>rotación</strong> (a²&gt;b²,
    ω=√(a²−b²)) → órbita <strong>circular</strong> (<em>elíptico</em>); domina el
    <strong>boost</strong> (a²&lt;b², μ=√(b²−a²)) → órbita <strong>hiperbólica</strong>
    (<em>hiperbólico</em>); en el filo a²=b² la órbita degenera en una
    <strong>recta</strong> (<em>parabólico</em>). Arrastra
    <span style="color:var(--ink)">p₀</span>, mezcla J/K con λ y anima t: la misma
    trichotomía elíptico / parabólico / hiperbólico de toda la obra.
  </p>
</div>

<style>
  .viz {
    margin: 2rem 0;
    background: var(--bg-soft);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 0.8rem;
  }
  .board {
    width: 100%;
    max-width: 420px;
    display: block;
    margin: 0 auto;
    border-radius: 8px;
    touch-action: none;
  }
  .readout {
    display: flex;
    gap: 0.6rem;
    margin: 0.8rem 0.2rem 0.2rem;
    flex-wrap: wrap;
  }
  .metric {
    flex: 1 1 22%;
    background: var(--panel);
    border-radius: 8px;
    padding: 0.5rem 0.7rem;
    font-family: var(--font-sans);
  }
  .metric.hl {
    background: linear-gradient(180deg, rgba(168, 50, 74, 0.35), var(--panel));
    border: 1px solid var(--curtain-bright);
  }
  .metric .label {
    display: block;
    font-size: 0.64rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-faint);
  }
  .metric .val {
    font-size: 1.35rem;
    color: var(--brass-soft);
    font-weight: 700;
  }
  .controls {
    display: flex;
    gap: 0.7rem;
    align-items: center;
    flex-wrap: wrap;
    margin: 0.7rem 0.2rem;
    font-family: var(--font-sans);
    font-size: 0.85rem;
    color: var(--ink-dim);
  }
  .presets {
    display: inline-flex;
    gap: 0.35rem;
    flex-wrap: wrap;
  }
  .controls button {
    background: var(--panel);
    color: var(--ink);
    border: 1px solid var(--line);
    padding: 0.35rem 0.7rem;
    border-radius: 6px;
    cursor: pointer;
    font-family: var(--font-sans);
    font-size: 0.78rem;
  }
  .controls button.active {
    background: var(--curtain);
    border-color: var(--curtain-bright);
  }
  .controls label {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-faint);
  }
  .controls input[type='range'] {
    width: 120px;
    accent-color: var(--brass);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.6rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
