<script>
  // El producto cuña u ∧ v mide el ÁREA ORIENTADA del paralelogramo
  // generado por dos vectores:  u ∧ v = u_x·v_y − u_y·v_x = det[u v].
  // Es el valor de la 2-forma dx∧dy sobre el par (u, v). Antisimétrico:
  // intercambiar u y v cambia el signo (u∧v = −v∧u).

  const S = 400;
  const CX = S / 2,
    CY = S / 2;
  const SC = 46; // px por unidad

  let u = $state([1.8, 0.6]); // vector u (azul, --geo)
  let v = $state([0.7, 1.7]); // vector v (naranja, --vec)
  let dragging = $state(''); // 'u' | 'v' | ''

  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  // área orientada = determinante
  const wedge = $derived(u[0] * v[1] - u[1] * v[0]);
  const sign = $derived(wedge > 1e-6 ? 1 : wedge < -1e-6 ? -1 : 0);

  // colores según signo
  const POS = '#5fb6d6'; // antihorario (u→v): azul
  const NEG = '#ff7a59'; // horario: naranja
  const fillCol = $derived(sign >= 0 ? POS : NEG);

  // vértices del paralelogramo:  0, u, u+v, v
  const poly = $derived(
    [
      toPx([0, 0]),
      toPx(u),
      toPx([u[0] + v[0], u[1] + v[1]]),
      toPx(v),
    ]
      .map((p) => p.join(','))
      .join(' '),
  );

  // rejilla de fondo
  const grid = $derived(buildGrid());
  function buildGrid() {
    const out = [];
    for (let k = -4; k <= 4; k++) {
      out.push({ a: toPx([k, -4.2]), b: toPx([k, 4.2]) }); // verticales
      out.push({ a: toPx([-4.2, k]), b: toPx([4.2, k]) }); // horizontales
    }
    return out;
  }

  // ---- interacción ----
  let svgEl;
  function pointer(e) {
    const r = svgEl.getBoundingClientRect();
    return fromPx(((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S);
  }
  function move(e) {
    if (!dragging) return;
    e.preventDefault();
    const p = pointer(e);
    const cl = [Math.max(-3.6, Math.min(3.6, p[0])), Math.max(-3.6, Math.min(3.6, p[1]))];
    if (dragging === 'u') u = cl;
    else v = cl;
  }
  const uPx = $derived(toPx(u));
  const vPx = $derived(toPx(v));

  // centroide del paralelogramo para la etiqueta de signo
  const labelPx = $derived(toPx([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]));
</script>

<div class="viz">
  <svg
    bind:this={svgEl}
    viewBox={`0 0 ${S} ${S}`}
    class="board"
    onpointermove={move}
    onpointerup={() => (dragging = '')}
    onpointerleave={() => (dragging = '')}
    role="application"
    aria-label="Producto cuña como área orientada"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <!-- rejilla -->
    {#each grid as ln}
      <line x1={ln.a[0]} y1={ln.a[1]} x2={ln.b[0]} y2={ln.b[1]} stroke="#262138" stroke-width="1" />
    {/each}
    <!-- ejes -->
    <line x1={toPx([-4.2, 0])[0]} y1={CY} x2={toPx([4.2, 0])[0]} y2={CY} stroke="#3a3553" stroke-width="1.6" />
    <line x1={CX} y1={toPx([0, -4.2])[1]} x2={CX} y2={toPx([0, 4.2])[1]} stroke="#3a3553" stroke-width="1.6" />

    <!-- paralelogramo -->
    <polygon points={poly} fill={fillCol} fill-opacity="0.22" stroke={fillCol} stroke-width="1.5" stroke-opacity="0.6" />

    <defs>
      <marker id="ah-u" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#5fb6d6" />
      </marker>
      <marker id="ah-v2" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#ff7a59" />
      </marker>
    </defs>

    <!-- arco de orientación u→v -->
    {#if sign !== 0}
      <text x={labelPx[0]} y={labelPx[1]} text-anchor="middle" dominant-baseline="middle" font-size="22" fill={fillCol} font-family="serif" opacity="0.85">{sign > 0 ? '+' : '−'}</text>
    {/if}

    <!-- vectores -->
    <line x1={CX} y1={CY} x2={uPx[0]} y2={uPx[1]} stroke="#5fb6d6" stroke-width="3" marker-end="url(#ah-u)" />
    <line x1={CX} y1={CY} x2={vPx[0]} y2={vPx[1]} stroke="#ff7a59" stroke-width="3" marker-end="url(#ah-v2)" />

    <!-- handles -->
    <circle cx={uPx[0]} cy={uPx[1]} r="9" fill="#5fb6d6" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = 'u')} />
    <circle cx={vPx[0]} cy={vPx[1]} r="9" fill="#ff7a59" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = 'v')} />
    <circle cx={CX} cy={CY} r="3" fill="#ece7df" />
  </svg>

  <div class="readout">
    <div class="metric">
      <span class="label"><span style="color:var(--geo)">u</span> = (uₓ, u_y)</span>
      <span class="val">({u[0].toFixed(1)}, {u[1].toFixed(1)})</span>
    </div>
    <div class="metric">
      <span class="label"><span style="color:var(--vec)">v</span> = (vₓ, v_y)</span>
      <span class="val">({v[0].toFixed(1)}, {v[1].toFixed(1)})</span>
    </div>
    <div class="metric hl">
      <span class="label">u ∧ v (área orientada)</span>
      <span class="val">{wedge.toFixed(2)} <span class="sgn">{sign > 0 ? '↺ +' : sign < 0 ? '↻ −' : '0'}</span></span>
    </div>
    <div class="metric">
      <span class="label">|área|</span>
      <span class="val">{Math.abs(wedge).toFixed(2)}</span>
    </div>
  </div>

  <p class="caption">
    Una <strong>2-forma</strong> mide <strong>área orientada</strong>. El
    <strong>producto cuña</strong> de <span style="color:var(--geo)">u</span> y
    <span style="color:var(--vec)">v</span> es el área (con signo) del paralelogramo que generan:
    <strong>u ∧ v = uₓv_y − u_yvₓ</strong> — exactamente un <strong>determinante</strong>, el valor de
    <strong>dx∧dy</strong> sobre el par. Es <strong>antisimétrico</strong>
    (<strong>dx∧dy = −dy∧dx</strong>, <strong>dx∧dx = 0</strong>): por eso al
    <strong>cruzar</strong> los vectores el signo se invierte (u∧v = −v∧u). Arrastra los extremos:
    cuando <span style="color:var(--geo)">u</span>→<span style="color:var(--vec)">v</span> gira en sentido
    <span style="color:var(--geo)">antihorario</span> el área es <span style="color:var(--geo)">positiva</span>;
    al pasar al sentido <span style="color:var(--vec)">horario</span> se vuelve
    <span style="color:var(--vec)">negativa</span>, y cuando se alinean (área 0) el paralelogramo
    colapsa.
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
    max-width: 400px;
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
  .metric .sgn {
    font-size: 0.85rem;
    color: var(--ink-dim);
    font-weight: 600;
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.7rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
