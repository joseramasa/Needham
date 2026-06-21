<script>
  // Modelo del SEMIPLANO superior de Poincaré  {y > 0},  métrica  ds = |dz| / y.
  // Las geodésicas son rectas VERTICALES y SEMICIRCUNFERENCIAS centradas en el eje real.
  // Bonus (óptica de Fermat, cap. 5.5): un rayo en un medio con índice n(y) = 1/y
  // se curva por la ley de Snell  n·sinθ = cte  y traza exactamente esa semicircunferencia.

  const W = 460,
    H = 300;
  const CX = W / 2; // x = 0 en el centro
  const baseY = H - 26; // recta y = 0 (eje real, "el infinito")
  const topY = 14;
  const scale = 95; // px por unidad (igual en x e y → los semicírculos salen redondos)

  const XMAX = (CX - 14) / scale;
  const YMAX = (baseY - topY) / scale;
  const YMIN = 0.09;

  // Dos puntos arrastrables (coordenadas math, y > 0)
  let pts = $state([
    [-0.85, 0.65],
    [0.95, 0.55],
  ]);
  let dragging = $state(-1);
  let optics = $state(false);

  function toPx(p) {
    return [CX + p[0] * scale, baseY - p[1] * scale];
  }
  function fromPx(x, y) {
    return [(x - CX) / scale, (baseY - y) / scale];
  }
  function clampPt(p) {
    let x = Math.max(-XMAX, Math.min(XMAX, p[0]));
    let y = Math.max(YMIN, Math.min(YMAX, p[1]));
    return [x, y];
  }

  const P = $derived(pts[0]);
  const Q = $derived(pts[1]);
  const vertical = $derived(Math.abs(P[0] - Q[0]) < 1e-3);

  // geodésica: semicírculo centrado en el eje real, o vertical
  const geo = $derived(buildGeo());
  function buildGeo() {
    if (vertical) {
      const x = (P[0] + Q[0]) / 2;
      return { type: 'vertical', x };
    }
    const x0 =
      ((P[0] * P[0] + P[1] * P[1]) - (Q[0] * Q[0] + Q[1] * Q[1])) / (2 * (P[0] - Q[0]));
    const r = Math.hypot(P[0] - x0, P[1]);
    return { type: 'arc', x0, r };
  }

  // trazo de la geodésica completa (la "recta" entera), solo y > 0
  const geoPath = $derived(buildGeoPath());
  function buildGeoPath() {
    if (geo.type === 'vertical') {
      const a = toPx([geo.x, 0]);
      const b = toPx([geo.x, YMAX]);
      return `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    }
    const pts2 = [];
    for (let i = 0; i <= 60; i++) {
      const ang = (Math.PI * i) / 60; // 0..π → semicírculo superior
      const x = geo.x0 + geo.r * Math.cos(ang);
      const y = geo.r * Math.sin(ang);
      pts2.push(toPx([x, y]));
    }
    return pts2.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  }

  // rejilla: líneas horizontales en progresión geométrica en y
  // (pasos hiperbólicos iguales ⇒ se amontonan cerca de y = 0: la regla se encoge)
  const hLines = $derived(buildHLines());
  function buildHLines() {
    const ys = [];
    let y = YMAX;
    for (let k = 0; k < 12 && y > YMIN; k++) {
      ys.push(y);
      y *= 0.72;
    }
    return ys;
  }
  const vLines = $derived([-2, -1, 0, 1, 2].filter((x) => Math.abs(x) <= XMAX));

  // --- óptica: muestreo de normales (verticales) y ángulo de Snell en 2 puntos ---
  const snell = $derived(geo.type === 'arc' ? 1 / geo.r : 0); // n·sinθ = 1/r
  const snellMarks = $derived(buildSnell());
  function buildSnell() {
    if (geo.type !== 'arc') return [];
    const marks = [];
    for (const ang of [0.62, 1.15]) {
      // punto sobre el arco
      const x = geo.x0 + geo.r * Math.cos(ang);
      const y = geo.r * Math.sin(ang);
      if (y < YMIN || y > YMAX || Math.abs(x) > XMAX) continue;
      const c = toPx([x, y]);
      // normal a la interfaz (vertical)
      const nTop = toPx([x, y + 0.32]);
      const nBot = toPx([x, Math.max(YMIN, y - 0.32)]);
      // dirección del rayo (tangente al círculo): (-sinθ, cosθ) con θ = ang
      const dir = [-Math.sin(ang), Math.cos(ang)];
      const tlen = 0.34 * scale;
      const t1 = [c[0] - dir[0] * tlen, c[1] + dir[1] * tlen];
      const t2 = [c[0] + dir[0] * tlen, c[1] - dir[1] * tlen];
      marks.push({ c, nTop, nBot, t1, t2, theta: (ang * 180) / Math.PI });
    }
    return marks;
  }

  // --- interacción ---
  let svgEl;
  function pointer(e) {
    const rect = svgEl.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    return fromPx(x, y);
  }
  function down(i) {
    dragging = i;
  }
  function move(e) {
    if (dragging < 0) return;
    e.preventDefault();
    pts[dragging] = clampPt(pointer(e));
    pts = [...pts];
  }
  function up() {
    dragging = -1;
  }
  function reset() {
    pts = [
      [-0.85, 0.65],
      [0.95, 0.55],
    ];
  }
</script>

<svg
  bind:this={svgEl}
  viewBox={`0 0 ${W} ${H}`}
  class="viz"
  onpointermove={move}
  onpointerup={up}
  onpointerleave={up}
  role="application"
  aria-label="Semiplano de Poincaré interactivo"
>
  <rect x="0" y="0" width={W} height={H} fill="#15121f" />

  <!-- óptica: capas de índice n(y) = 1/y (más oscuro abajo = luz más lenta) -->
  {#if optics}
    {#each hLines as y, i}
      {@const yp = baseY - y * scale}
      {@const yp2 = baseY - (hLines[i + 1] ?? 0) * scale}
      <rect x="0" y={yp} width={W} height={Math.max(0, yp2 - yp)} fill="#5fb6d6" opacity={0.03 + 0.05 * i} />
    {/each}
  {/if}

  <!-- rejilla (la regla se encoge cerca de y = 0) -->
  {#each hLines as y}
    {@const yp = baseY - y * scale}
    <line x1="0" y1={yp} x2={W} y2={yp} stroke="#33304a" stroke-width="1" />
  {/each}
  {#each vLines as x}
    {@const xp = CX + x * scale}
    <line x1={xp} y1={topY} x2={xp} y2={baseY} stroke="#2a2740" stroke-width="1" />
  {/each}

  <!-- eje real (borde, el infinito) -->
  <line x1="0" y1={baseY} x2={W} y2={baseY} stroke="#5fb6d6" stroke-width="2.5" />

  <!-- geodésica -->
  <path d={geoPath} fill="none" stroke={optics ? '#ffd2c4' : '#d9b46a'} stroke-width="2.5" stroke-linecap="round" />

  <!-- óptica: normales y ángulos de Snell -->
  {#if optics}
    {#each snellMarks as m}
      <line x1={m.nBot[0]} y1={m.nBot[1]} x2={m.nTop[0]} y2={m.nTop[1]} stroke="#5fb6d6" stroke-width="1" stroke-dasharray="3 3" />
      <line x1={m.t1[0]} y1={m.t1[1]} x2={m.t2[0]} y2={m.t2[1]} stroke="#ff7a59" stroke-width="2" />
      <circle cx={m.c[0]} cy={m.c[1]} r="3.5" fill="#ff7a59" />
      <text x={m.c[0] + 8} y={m.c[1] - 6} fill="#ffd2c4" font-size="11" font-family="ui-sans-serif, system-ui">θ≈{m.theta.toFixed(0)}°</text>
    {/each}
  {/if}

  <!-- puntos arrastrables -->
  {#each pts as v, i}
    {@const p = toPx(v)}
    <circle cx={p[0]} cy={p[1]} r="8" fill="#ff7a59" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => down(i)} />
  {/each}
</svg>

<div class="readout">
  <div class="metric">
    <span class="label">Tipo de geodésica</span>
    <span class="val">{geo.type === 'vertical' ? 'vertical' : 'semicírculo'}</span>
  </div>
  <div class="metric">
    <span class="label">Métrica</span>
    <span class="val">ds = |dz| / y</span>
  </div>
  {#if optics && geo.type === 'arc'}
    <div class="metric hl">
      <span class="label">Invariante de Snell  n·sinθ</span>
      <span class="val">{snell.toFixed(3)} = 1/r</span>
    </div>
  {/if}
</div>

<div class="controls">
  <button onclick={reset}>↺ Reiniciar</button>
  <label class="chk"><input type="checkbox" bind:checked={optics} /> Rayo de luz (Snell / Fermat)</label>
</div>

<p class="caption">
  Arrastra los <span style="color:var(--vec)">puntos</span> (siempre con y &gt; 0). Su
  <span style="color:var(--brass)">geodésica</span> es una recta vertical (si comparten x) o una
  <strong>semicircunferencia centrada en el eje real</strong>. El
  <span style="color:var(--geo)">eje real</span> es el borde, infinitamente lejos: la métrica
  <em>ds = |dz|/y</em> hace que la regla se encoja al acercarse — por eso las líneas horizontales se
  amontonan abajo. Activa el <strong>rayo de luz</strong>: en un medio con índice
  <em>n(y) = 1/y</em> (la luz va más lenta arriba), la ley de Snell <em>n·sinθ = cte</em> curva el
  rayo por <strong>exactamente esa misma semicircunferencia</strong>. El principio de Fermat —el camino
  más rápido— encuentra las geodésicas hiperbólicas.
</p>

<style>
  .viz {
    width: 100%;
    max-width: 460px;
    display: block;
    margin: 1.4rem auto 0.6rem;
    touch-action: none;
    border-radius: 10px;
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
    font-size: 1.2rem;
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
</style>
