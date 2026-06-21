<script>
  // Las isometrías del disco de Poincaré son transformaciones de Möbius.
  // Automorfismo del disco unidad:  M(z) = e^{iα} · (z − a) / (1 − ā·z),  |a| < 1.
  // Mapea el disco en sí mismo y es una isometría hiperbólica: conserva
  // ángulos y distancias hiperbólicas. Aquí movemos un triángulo geodésico.
  import { autoMotion } from '../../lib/motion';

  const S = 440;
  const CX = S / 2,
    CY = S / 2;
  const Rpx = S / 2 - 16;
  const RMAX = 0.93;

  // Triángulo original (coordenadas math, disco unidad)
  const base = [
    [0.0, 0.5],
    [-0.5, -0.3],
    [0.5, -0.3],
  ];

  // Parámetros de la transformación
  let d = $state(0.9); // "traslación hiperbólica" a lo largo del eje x
  let alpha = $state(0.0); // rotación (radianes)
  let moving = $state(autoMotion()); // animación automática del parámetro d
  let t = 0; // fase de la animación
  let raf;

  // ---- aritmética compleja (z = [re, im]) ----
  const cadd = (A, B) => [A[0] + B[0], A[1] + B[1]];
  const csub = (A, B) => [A[0] - B[0], A[1] - B[1]];
  const cmul = (A, B) => [A[0] * B[0] - A[1] * B[1], A[0] * B[1] + A[1] * B[0]];
  const cconj = (A) => [A[0], -A[1]];
  function cdiv(A, B) {
    const den = B[0] * B[0] + B[1] * B[1];
    return [(A[0] * B[0] + A[1] * B[1]) / den, (A[1] * B[0] - A[0] * B[1]) / den];
  }

  // a = tanh(d/2) sobre el eje x → traslada por la geodésica horizontal
  const aVec = $derived([Math.tanh(d / 2), 0]);
  const rot = $derived([Math.cos(alpha), Math.sin(alpha)]); // e^{iα}

  function mobius(z) {
    const num = csub(z, aVec); // z − a
    const den = csub([1, 0], cmul(cconj(aVec), z)); // 1 − ā·z
    return cmul(rot, cdiv(num, den)); // e^{iα}·(…)
  }

  const moved = $derived(base.map((p) => mobius(p)));

  // ---- geometría de geodésicas (idéntica al disco de Poincaré) ----
  function toPx(p) {
    return [CX + p[0] * Rpx, CY - p[1] * Rpx];
  }
  function circleThru(P, Q, R) {
    const [ax, ay] = P,
      [bx, by] = Q,
      [cx, cy] = R;
    const dd = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(dd) < 1e-9) return null;
    const a2 = ax * ax + ay * ay,
      b2 = bx * bx + by * by,
      c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / dd;
    const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / dd;
    return { c: [ux, uy], r: Math.hypot(ax - ux, ay - uy) };
  }
  function straight(A, B, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const tt = i / n;
      pts.push([A[0] + (B[0] - A[0]) * tt, A[1] + (B[1] - A[1]) * tt]);
    }
    return pts;
  }
  function geodesicSamples(A, B, n = 40) {
    const cross = A[0] * B[1] - A[1] * B[0];
    if (Math.abs(cross) < 1e-4) return straight(A, B, n).map(toPx);
    const nA = A[0] * A[0] + A[1] * A[1];
    const Ai = [A[0] / nA, A[1] / nA];
    const circ = circleThru(A, B, Ai);
    if (!circ) return straight(A, B, n).map(toPx);
    const { c, r } = circ;
    const aA = Math.atan2(A[1] - c[1], A[0] - c[0]);
    const aB = Math.atan2(B[1] - c[1], B[0] - c[0]);
    let dd = aB - aA;
    while (dd > Math.PI) dd -= 2 * Math.PI;
    while (dd < -Math.PI) dd += 2 * Math.PI;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const ang = aA + (dd * i) / n;
      pts.push([c[0] + r * Math.cos(ang), c[1] + r * Math.sin(ang)]);
    }
    return pts.map(toPx);
  }
  function pathFrom(samples) {
    return samples.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  }

  // ángulo interior en un vértice de un triángulo dado por su lista de aristas
  function angleAt(i, edges) {
    const out1 = edges[i];
    const o1 = [out1[1][0] - out1[0][0], out1[1][1] - out1[0][1]];
    const prev = edges[(i + 2) % 3];
    const L = prev.length - 1;
    const o2 = [prev[L - 1][0] - prev[L][0], prev[L - 1][1] - prev[L][1]];
    const a1 = Math.atan2(o1[1], o1[0]);
    const a2 = Math.atan2(o2[1], o2[0]);
    let dd = Math.abs(a1 - a2);
    if (dd > Math.PI) dd = 2 * Math.PI - dd;
    return dd;
  }
  function triEdges(v) {
    return [geodesicSamples(v[0], v[1]), geodesicSamples(v[1], v[2]), geodesicSamples(v[2], v[0])];
  }
  function sumDeg(v) {
    const e = triEdges(v);
    const s = [0, 1, 2].reduce((acc, i) => acc + angleAt(i, e), 0);
    return (s * 180) / Math.PI;
  }

  const baseEdges = $derived(triEdges(base));
  const movedEdges = $derived(triEdges(moved));
  const sumBase = $derived(sumDeg(base));
  const sumMoved = $derived(sumDeg(moved));

  // animación: d oscila suavemente
  function tick() {
    t += 0.012;
    d = 0.9 + 0.8 * Math.sin(t);
    raf = requestAnimationFrame(tick);
  }
  $effect(() => {
    if (moving) raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  function reset() {
    moving = false;
    d = 0.9;
    alpha = 0;
  }
</script>

<svg viewBox={`0 0 ${S} ${S}`} class="viz" role="img" aria-label="Isometría de Möbius del disco de Poincaré">
  <!-- borde (infinito) -->
  <circle cx={CX} cy={CY} r={Rpx} fill="#15121f" stroke="#5fb6d6" stroke-width="2" />

  <!-- geodésica eje de la traslación (diámetro horizontal) -->
  <path d={pathFrom(geodesicSamples([-0.92, 0], [0.92, 0]))} fill="none" stroke="#33304a" stroke-width="1" stroke-dasharray="4 4" />

  <!-- triángulo original, tenue -->
  {#each baseEdges as e}
    <path d={pathFrom(e)} fill="none" stroke="#6b5a36" stroke-width="2" stroke-linecap="round" opacity="0.55" />
  {/each}
  {#each base as v}
    {@const p = toPx(v)}
    <circle cx={p[0]} cy={p[1]} r="5" fill="#6b5a36" opacity="0.7" />
  {/each}

  <!-- triángulo transformado, destacado -->
  {#each movedEdges as e}
    <path d={pathFrom(e)} fill="none" stroke="#d9b46a" stroke-width="2.5" stroke-linecap="round" />
  {/each}
  {#each moved as v}
    {@const p = toPx(v)}
    <circle cx={p[0]} cy={p[1]} r="7" fill="#ff7a59" stroke="#0d0b14" stroke-width="2" />
  {/each}
</svg>

<div class="readout">
  <div class="metric">
    <span class="label">Parámetro a = tanh(d/2)</span>
    <span class="val">{aVec[0].toFixed(3)}</span>
  </div>
  <div class="metric">
    <span class="label">Rotación α</span>
    <span class="val">{((alpha * 180) / Math.PI).toFixed(0)}°</span>
  </div>
  <div class="metric hl">
    <span class="label">Suma de ángulos (invariante)</span>
    <span class="val">{sumBase.toFixed(0)}° → {sumMoved.toFixed(0)}°</span>
  </div>
</div>

<div class="controls">
  <label class="rng">
    Traslación d
    <input type="range" min="-2" max="2" step="0.01" bind:value={d} oninput={() => (moving = false)} />
  </label>
  <label class="rng">
    Rotación α
    <input type="range" min="-3.14159" max="3.14159" step="0.01" bind:value={alpha} oninput={() => (moving = false)} />
  </label>
  <label class="chk"><input type="checkbox" bind:checked={moving} /> Mover</label>
  <button onclick={reset}>↺ Reiniciar</button>
</div>

<p class="caption">
  El triángulo <span style="color:var(--brass-soft)">tenue</span> es el original; el
  <span style="color:var(--vec)">destacado</span> es su imagen bajo la Möbius
  <em>M(z) = e<sup>iα</sup>(z − a)/(1 − āz)</em>. Por más que lo deslices por una
  <span style="color:var(--geo)">geodésica</span> o lo rotes, la <strong>suma de sus ángulos no cambia</strong>:
  es una <strong>isometría</strong> (movimiento rígido) del plano hiperbólico — ángulos y distancias
  hiperbólicas se conservan. Las isometrías del disco son exactamente las transformaciones de Möbius
  que lo preservan: la geometría se vuelve <strong>álgebra de ℂ</strong>.
</p>

<style>
  .viz {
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
    font-size: 1.3rem;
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
  .rng {
    display: inline-flex;
    flex-direction: column;
    gap: 0.2rem;
    font-size: 0.78rem;
  }
  .rng input {
    width: 130px;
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
</style>
