<script>
  // El boost de Lorentz como ROTACIÓN HIPERBÓLICA del espaciotiempo.
  // Diagrama de Minkowski (ct vertical, x horizontal). La rapidez φ juega el
  // papel del ángulo: β = tanh φ = v/c y el factor de Lorentz γ = cosh φ.
  // La transformación es
  //     ct' = ct·cosh φ − x·sinh φ
  //     x'  =  x·cosh φ − ct·sinh φ
  // Es la geometría hiperbólica del Acto II con un signo cambiado en la métrica:
  // en vez de x²+y² se conserva ct²−x², y las hipérbolas ct²−x²=±1 hacen de
  // "circunferencias" invariantes. El cono de luz (ct=±x) queda fijo.

  const S = 420;
  const CX = S / 2,
    CY = S / 2;
  const SC = 76; // px por unidad
  const R = 2.55; // semirango visible (en unidades)

  let phi = $state(0.55); // rapidez
  let evt = $state([0.9, 1.45]); // evento en (x, ct) del marco original
  let dragging = $state(false);

  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC]; // p = [x, ct]
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  const b = $derived(Math.tanh(phi)); // β = v/c
  const ch = $derived(Math.cosh(phi)); // γ
  const sh = $derived(Math.sinh(phi));

  // Coordenadas del evento en el marco boostado
  const Ex = $derived(evt[0]);
  const Ect = $derived(evt[1]);
  const xp = $derived(Ex * ch - Ect * sh);
  const ctp = $derived(Ect * ch - Ex * sh);

  // --- ejes del observador en movimiento ---
  // ct'-axis: worldline x = (tanh φ)·ct  → dirección (b, 1)
  // x'-axis : simultaneidad ct = (tanh φ)·x → dirección (1, b)
  const ctAxis = $derived([toPx([b * -R, -R]), toPx([b * R, R])]);
  const xAxis = $derived([toPx([-R, b * -R]), toPx([R, b * R])]);

  // Pies de proyección sobre los ejes boostados.
  // Hacia ct'-axis siguiendo una recta paralela al x'-axis (lectura de ct').
  // Hacia x'-axis siguiendo una recta paralela al ct'-axis (lectura de x').
  const foot = $derived.by(() => {
    const den = 1 - b * b || 1e-9;
    // a: avance en dirección (1,b) hasta el ct'-axis
    const a = (b * Ect - Ex) / den;
    const s = Ect + a * b;
    const f1 = [b * s, s]; // sobre ct'-axis
    // c: avance en dirección (b,1) hasta el x'-axis
    const c = (b * Ex - Ect) / den;
    const t = Ex + c * b;
    const f2 = [t, b * t]; // sobre x'-axis
    return { f1, f2 };
  });

  // --- hipérbolas de calibración invariantes ---
  function hyperbola(kind, sign) {
    // kind 'ct': ct²−x²=1 → ct = sign·√(1+x²)
    // kind 'x' : x²−ct²=1 → x  = sign·√(1+ct²)
    const pts = [];
    const N = 64;
    for (let i = 0; i <= N; i++) {
      const u = -R + (2 * R * i) / N;
      if (kind === 'ct') pts.push([u, sign * Math.sqrt(1 + u * u)]);
      else pts.push([sign * Math.sqrt(1 + u * u), u]);
    }
    return pts;
  }
  const hyp = [
    hyperbola('ct', 1),
    hyperbola('ct', -1),
    hyperbola('x', 1),
    hyperbola('x', -1),
  ];

  function poly(pts) {
    return pts.map((p, i) => `${i ? 'L' : 'M'}${toPx(p).join(' ')}`).join(' ');
  }

  let svgEl;
  function pointer(e) {
    const r = svgEl.getBoundingClientRect();
    return fromPx(((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S);
  }
  function move(e) {
    if (!dragging) return;
    e.preventDefault();
    const p = pointer(e);
    evt = [Math.max(-R, Math.min(R, p[0])), Math.max(-R, Math.min(R, p[1]))];
  }

  const Epx = $derived(toPx(evt));
  const F1px = $derived(toPx(foot.f1));
  const F2px = $derived(toPx(foot.f2));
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
    aria-label="Boost de Lorentz: rotación hiperbólica en el diagrama de Minkowski"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <!-- ejes originales (x, ct) -->
    <line x1={toPx([-R, 0])[0]} y1={toPx([-R, 0])[1]} x2={toPx([R, 0])[0]} y2={toPx([R, 0])[1]} stroke="var(--line)" stroke-width="1.5" />
    <line x1={toPx([0, -R])[0]} y1={toPx([0, -R])[1]} x2={toPx([0, R])[0]} y2={toPx([0, R])[1]} stroke="var(--line)" stroke-width="1.5" />

    <!-- hipérbolas invariantes ct²−x²=±1, x²−ct²=±1 -->
    {#each hyp as h}
      <path d={poly(h)} fill="none" stroke="#33304a" stroke-width="1.4" />
    {/each}

    <!-- cono de luz ct=±x (invariante) -->
    <line x1={toPx([-R, -R])[0]} y1={toPx([-R, -R])[1]} x2={toPx([R, R])[0]} y2={toPx([R, R])[1]} stroke="var(--brass)" stroke-width="1.8" opacity="0.55" stroke-dasharray="6 5" />
    <line x1={toPx([-R, R])[0]} y1={toPx([-R, R])[1]} x2={toPx([R, -R])[0]} y2={toPx([R, -R])[1]} stroke="var(--brass)" stroke-width="1.8" opacity="0.55" stroke-dasharray="6 5" />

    <!-- ejes del observador en movimiento (cierran como tijeras hacia el cono) -->
    <line x1={ctAxis[0][0]} y1={ctAxis[0][1]} x2={ctAxis[1][0]} y2={ctAxis[1][1]} stroke="var(--geo)" stroke-width="2.6" />
    <line x1={xAxis[0][0]} y1={xAxis[0][1]} x2={xAxis[1][0]} y2={xAxis[1][1]} stroke="var(--vec)" stroke-width="2.6" />
    <text x={ctAxis[1][0] + 6} y={ctAxis[1][1] + 4} fill="var(--geo)" font-size="13" font-style="italic">ct′</text>
    <text x={xAxis[1][0] + 4} y={xAxis[1][1] + 14} fill="var(--vec)" font-size="13" font-style="italic">x′</text>

    <!-- proyecciones al marco ORIGINAL (paralelas a los ejes x y ct) -->
    <line x1={Epx[0]} y1={Epx[1]} x2={toPx([0, Ect])[0]} y2={toPx([0, Ect])[1]} stroke="var(--ink-faint)" stroke-width="1.2" stroke-dasharray="3 3" />
    <line x1={Epx[0]} y1={Epx[1]} x2={toPx([Ex, 0])[0]} y2={toPx([Ex, 0])[1]} stroke="var(--ink-faint)" stroke-width="1.2" stroke-dasharray="3 3" />

    <!-- proyecciones al marco BOOSTADO (paralelas a los ejes x′ y ct′) -->
    <line x1={Epx[0]} y1={Epx[1]} x2={F1px[0]} y2={F1px[1]} stroke="var(--geo)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.85" />
    <line x1={Epx[0]} y1={Epx[1]} x2={F2px[0]} y2={F2px[1]} stroke="var(--vec)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.85" />
    <circle cx={F1px[0]} cy={F1px[1]} r="3.5" fill="var(--geo)" />
    <circle cx={F2px[0]} cy={F2px[1]} r="3.5" fill="var(--vec)" />

    <!-- evento arrastrable -->
    <circle cx={Epx[0]} cy={Epx[1]} r="8" fill="#ece7df" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = true)} />
  </svg>

  <div class="readout">
    <div class="metric">
      <span class="label">Rapidez φ</span>
      <span class="val">{phi.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">β = tanh φ = v/c</span>
      <span class="val">{b.toFixed(3)}</span>
    </div>
    <div class="metric">
      <span class="label">γ = cosh φ</span>
      <span class="val">{ch.toFixed(3)}</span>
    </div>
    <div class="metric hl">
      <span class="label">Evento (ct′, x′)</span>
      <span class="val">{ctp.toFixed(2)}, {xp.toFixed(2)}</span>
    </div>
  </div>

  <div class="controls">
    <label>
      Rapidez φ
      <input type="range" min="-1.2" max="1.2" step="0.01" bind:value={phi} />
    </label>
    <span class="hint">marco original (ct, x) = ({Ect.toFixed(2)}, {Ex.toFixed(2)})</span>
  </div>

  <p class="caption">
    Un boost de Lorentz es una <strong>rotación hiperbólica</strong> del espaciotiempo. El
    parámetro es la <span style="color:var(--brass)">rapidez φ</span>, con
    <strong>tanh φ = v/c</strong> y factor de Lorentz <strong>γ = cosh φ</strong>. Al variar φ, el eje
    <span style="color:var(--geo)">ct′</span> (la línea de universo del observador) y el eje
    <span style="color:var(--vec)">x′</span> (su línea de simultaneidad) se cierran como tijeras hacia el
    <span style="color:var(--brass)">cono de luz</span>, que permanece <em>invariante</em>. Las
    hipérbolas ct²−x²=±1 son las "circunferencias" de esta geometría: el intervalo ct²−x² se conserva,
    así que el evento se desliza sobre su hipérbola al cambiar φ. Y a diferencia de las velocidades, las
    <strong>rapideces se suman</strong>: dos boosts seguidos dan φ₁+φ₂ (por eso v nunca supera c). Es la
    geometría hiperbólica del Acto II, con un signo cambiado en la métrica.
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
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--ink-faint);
  }
  .metric .val {
    font-size: 1.25rem;
    color: var(--brass-soft);
    font-weight: 700;
  }
  .controls {
    display: flex;
    gap: 0.9rem;
    align-items: center;
    flex-wrap: wrap;
    margin: 0.7rem 0.2rem;
    font-family: var(--font-sans);
    font-size: 0.85rem;
    color: var(--ink-dim);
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
    width: 180px;
    accent-color: var(--brass);
  }
  .hint {
    font-size: 0.78rem;
    color: var(--ink-dim);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.6rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
