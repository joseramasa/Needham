<script>
  // Disco de Beltrami–Poincaré (modelo conforme del plano hiperbólico, K = -1).
  // Las geodésicas son arcos de circunferencia ortogonales al borde (o diámetros).
  // 100% SVG: no necesita Three.js.

  const S = 440; // tamaño del lienzo en px
  const CX = S / 2,
    CY = S / 2;
  const Rpx = S / 2 - 16; // radio del disco en px
  const RMAX = 0.93; // máximo radio (math) para los vértices

  // Vértices del triángulo (coordenadas math, disco unidad)
  let verts = $state([
    [0.0, 0.55],
    [-0.55, -0.35],
    [0.55, -0.35],
  ]);
  let dragging = $state(-1);
  let showGrid = $state(true);

  // ---- geometría ----
  function toPx(p) {
    return [CX + p[0] * Rpx, CY - p[1] * Rpx];
  }
  function fromPx(x, y) {
    return [(x - CX) / Rpx, -(y - CY) / Rpx];
  }
  function clampDisc(p) {
    const r = Math.hypot(p[0], p[1]);
    return r > RMAX ? [(p[0] / r) * RMAX, (p[1] / r) * RMAX] : p;
  }

  function circleThru(P, Q, R) {
    const [ax, ay] = P,
      [bx, by] = Q,
      [cx, cy] = R;
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-9) return null;
    const a2 = ax * ax + ay * ay,
      b2 = bx * bx + by * by,
      c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
    const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    return { c: [ux, uy], r: Math.hypot(ax - ux, ay - uy) };
  }

  function straight(A, B, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
    }
    return pts;
  }

  // Muestreo de la geodésica entre A y B (en px)
  function geodesicSamples(A, B, n = 40) {
    const cross = A[0] * B[1] - A[1] * B[0];
    if (Math.abs(cross) < 1e-4) return straight(A, B, n).map(toPx); // diámetro
    const nA = A[0] * A[0] + A[1] * A[1];
    const Ai = [A[0] / nA, A[1] / nA]; // inverso de A respecto al borde
    const circ = circleThru(A, B, Ai);
    if (!circ) return straight(A, B, n).map(toPx);
    const { c, r } = circ;
    const aA = Math.atan2(A[1] - c[1], A[0] - c[0]);
    const aB = Math.atan2(B[1] - c[1], B[0] - c[0]);
    let d = aB - aA;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI; // arco menor (interior)
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = aA + (d * i) / n;
      pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
    }
    return pts.map(toPx);
  }

  function pathFrom(samples) {
    return samples.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  }

  // ángulo interior en un vértice, entre las direcciones salientes de las dos aristas
  function angleAt(i, edges) {
    // edges[i]: samples del lado verts[i]→verts[i+1]; edges[(i+2)%3]: verts[i-1]→verts[i]
    const out1 = edges[i];
    const o1 = [out1[1][0] - out1[0][0], out1[1][1] - out1[0][1]]; // saliente desde verts[i]
    const prev = edges[(i + 2) % 3];
    const L = prev.length - 1;
    const o2 = [prev[L - 1][0] - prev[L][0], prev[L - 1][1] - prev[L][1]]; // saliente desde verts[i]
    const a1 = Math.atan2(o1[1], o1[0]);
    const a2 = Math.atan2(o2[1], o2[0]);
    let d = Math.abs(a1 - a2);
    if (d > Math.PI) d = 2 * Math.PI - d;
    return d; // radianes
  }

  const edges = $derived([
    geodesicSamples(verts[0], verts[1]),
    geodesicSamples(verts[1], verts[2]),
    geodesicSamples(verts[2], verts[0]),
  ]);
  const angs = $derived([0, 1, 2].map((i) => angleAt(i, edges)));
  const sumDeg = $derived((angs.reduce((a, b) => a + b, 0) * 180) / Math.PI);
  const defectDeg = $derived(180 - sumDeg); // = área hiperbólica (K=-1), en "radianes·(180/π)"

  // rejilla geodésica de fondo (diámetros + arcos)
  const gridLines = $derived(buildGrid());
  function buildGrid() {
    if (!showGrid) return [];
    const lines = [];
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * k) / 6;
      lines.push(geodesicSamples([0.9 * Math.cos(a), 0.9 * Math.sin(a)], [-0.9 * Math.cos(a), -0.9 * Math.sin(a)]));
    }
    const offs = [0.45, -0.45];
    for (const o of offs) {
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI * k) / 3;
        const dir = [Math.cos(a), Math.sin(a)];
        const perp = [-Math.sin(a), Math.cos(a)];
        const P = [dir[0] * 0.86 + perp[0] * o, dir[1] * 0.86 + perp[1] * o];
        const Q = [-dir[0] * 0.86 + perp[0] * o, -dir[1] * 0.86 + perp[1] * o];
        lines.push(geodesicSamples(clampDisc(P), clampDisc(Q)));
      }
    }
    return lines;
  }

  // ---- interacción ----
  let svgEl;
  function pointer(e) {
    const rect = svgEl.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * S;
    const y = ((e.clientY - rect.top) / rect.height) * S;
    return fromPx(x, y);
  }
  function down(i) {
    dragging = i;
  }
  function move(e) {
    if (dragging < 0) return;
    e.preventDefault();
    const p = clampDisc(pointer(e));
    verts[dragging] = p;
    verts = [...verts];
  }
  function up() {
    dragging = -1;
  }
  function reset() {
    verts = [
      [0.0, 0.55],
      [-0.55, -0.35],
      [0.55, -0.35],
    ];
  }
</script>

<svg
  bind:this={svgEl}
  viewBox={`0 0 ${S} ${S}`}
  class="disc"
  onpointermove={move}
  onpointerup={up}
  onpointerleave={up}
  role="application"
  aria-label="Disco de Poincaré interactivo"
>
  <!-- borde (infinito) -->
  <circle cx={CX} cy={CY} r={Rpx} fill="#15121f" stroke="#5fb6d6" stroke-width="2" />

  <!-- rejilla geodésica -->
  {#if showGrid}
    {#each gridLines as g}
      <path d={pathFrom(g)} fill="none" stroke="#33304a" stroke-width="1" />
    {/each}
  {/if}

  <!-- lados del triángulo -->
  {#each edges as e}
    <path d={pathFrom(e)} fill="none" stroke="#d9b46a" stroke-width="2.5" stroke-linecap="round" />
  {/each}

  <!-- vértices (arrastrables) -->
  {#each verts as v, i}
    {@const p = toPx(v)}
    <circle
      cx={p[0]}
      cy={p[1]}
      r="9"
      fill="#ff7a59"
      stroke="#0d0b14"
      stroke-width="2"
      style="cursor:grab"
      onpointerdown={() => down(i)}
    />
  {/each}
</svg>

<div class="readout">
  <div class="metric">
    <span class="label">Suma de ángulos</span>
    <span class="val">{sumDeg.toFixed(0)}°</span>
  </div>
  <div class="metric">
    <span class="label">Euclídeo sería</span>
    <span class="val">180°</span>
  </div>
  <div class="metric hl">
    <span class="label">Defecto = área hiperbólica</span>
    <span class="val">{defectDeg.toFixed(0)}°</span>
  </div>
</div>

<div class="controls">
  <button onclick={reset}>↺ Reiniciar triángulo</button>
  <label class="chk">
    <input type="checkbox" bind:checked={showGrid} /> Rejilla geodésica
  </label>
</div>

<p class="caption">
  Arrastra los <span style="color:var(--vec)">vértices</span>. Los
  <span style="color:var(--brass)">lados</span> son geodésicas: arcos que cortan el
  <span style="color:var(--geo)">borde</span> en ángulo recto. El borde está infinitamente lejos. En
  este mundo de curvatura negativa la suma de los ángulos de un triángulo es
  <strong>siempre menor que 180°</strong>, y lo que falta —el defecto— es exactamente su
  <strong>área</strong>. Acerca un vértice al borde y el triángulo se vuelve ideal: tres ángulos casi
  nulos, área máxima.
</p>

<style>
  .disc {
    width: 100%;
    max-width: 440px;
    display: block;
    margin: 1.4rem auto 0.6rem;
    touch-action: none;
    border-radius: 50%;
  }
  .readout {
    display: flex;
    gap: 0.6rem;
    margin: 0.4rem 0.2rem 0.2rem;
    flex-wrap: wrap;
  }
  .metric {
    flex: 1 1 30%;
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
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-faint);
  }
  .metric .val {
    font-size: 1.5rem;
    color: var(--brass-soft);
    font-weight: 700;
  }
  .controls {
    display: flex;
    gap: 1rem;
    align-items: center;
    flex-wrap: wrap;
    margin: 0.7rem 0.2rem;
    font-family: var(--font-sans);
    font-size: 0.85rem;
    color: var(--ink-dim);
  }
  .controls button {
    background: var(--curtain);
    color: var(--ink);
    border: none;
    padding: 0.45rem 0.9rem;
    border-radius: 6px;
    cursor: pointer;
    font-family: var(--font-sans);
    font-size: 0.85rem;
  }
  .controls button:hover {
    background: var(--curtain-bright);
  }
  .chk {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    cursor: pointer;
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.4rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
  .viz-wrap {
    margin: 2rem 0;
  }
</style>
