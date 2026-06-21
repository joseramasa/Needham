<script>
  // Una 1-forma ω se visualiza como una pila de láminas (líneas de nivel,
  // perpendiculares a su gradiente g). Su valor sobre un vector v es el
  // número (con signo) de láminas que v atraviesa:  ω(v) = g · v.

  const S = 400;
  const CX = S / 2,
    CY = S / 2;
  const SC = 46; // px por unidad

  let g = $state([1.0, 0.35]); // la 1-forma (su vector gradiente)
  let v = $state([1.6, 1.3]); // el vector a medir
  let dragging = $state(''); // 'g' | 'v' | ''

  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  // líneas de nivel  g·x = k  (k entero)
  const lines = $derived(buildLines());
  function buildLines() {
    const mag = Math.hypot(g[0], g[1]);
    if (mag < 1e-3) return [];
    const ux = g[0] / mag,
      uy = g[1] / mag; // dirección del gradiente
    const px = -uy,
      py = ux; // dirección de la lámina
    const ext = 7; // semilongitud de cada lámina (unidades)
    const kmax = Math.min(80, Math.ceil(mag * 6) + 1);
    const out = [];
    for (let k = -kmax; k <= kmax; k++) {
      // punto base de la línea g·x = k:  x0 = (k/mag) · u
      const bx = (k / mag) * ux,
        by = (k / mag) * uy;
      const A = toPx([bx + px * ext, by + py * ext]);
      const B = toPx([bx - px * ext, by - py * ext]);
      out.push({ k, A, B });
    }
    return out;
  }

  const omega = $derived(g[0] * v[0] + g[1] * v[1]); // ω(v) = g · v
  const lo = $derived(Math.min(0, omega));
  const hi = $derived(Math.max(0, omega));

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
    if (dragging === 'g') g = cl;
    else v = cl;
  }
  const gPx = $derived(toPx(g));
  const vPx = $derived(toPx(v));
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
    aria-label="1-forma como pila de láminas"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <!-- láminas de la 1-forma -->
    {#each lines as ln}
      {@const pierced = ln.k > lo + 1e-9 && ln.k < hi - 1e-9}
      <line
        x1={ln.A[0]}
        y1={ln.A[1]}
        x2={ln.B[0]}
        y2={ln.B[1]}
        stroke={pierced ? '#ff7a59' : ln.k === 0 ? '#9b8bc0' : '#3a3553'}
        stroke-width={pierced ? 2.4 : ln.k === 0 ? 2 : 1.3}
      />
    {/each}

    <!-- vector v -->
    <defs>
      <marker id="ah-v" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#ff7a59" />
      </marker>
      <marker id="ah-g" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#5fb6d6" />
      </marker>
    </defs>

    <line x1={CX} y1={CY} x2={vPx[0]} y2={vPx[1]} stroke="#ff7a59" stroke-width="3" marker-end="url(#ah-v)" />
    <!-- gradiente de la 1-forma (más corto, otro color) -->
    <line x1={CX} y1={CY} x2={gPx[0]} y2={gPx[1]} stroke="#5fb6d6" stroke-width="2.5" marker-end="url(#ah-g)" opacity="0.9" />

    <!-- handles -->
    <circle cx={vPx[0]} cy={vPx[1]} r="9" fill="#ff7a59" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = 'v')} />
    <circle cx={gPx[0]} cy={gPx[1]} r="8" fill="#5fb6d6" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = 'g')} />
    <circle cx={CX} cy={CY} r="3" fill="#ece7df" />
  </svg>

  <div class="readout">
    <div class="metric">
      <span class="label"><span style="color:var(--geo)">1-forma</span> · <span style="color:var(--vec)">vector v</span></span>
      <span class="val">{Math.hypot(g[0], g[1]).toFixed(1)} · ({v[0].toFixed(1)}, {v[1].toFixed(1)})</span>
    </div>
    <div class="metric">
      <span class="label">Láminas atravesadas</span>
      <span class="val">{(hi - lo).toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">ω(v) = g · v</span>
      <span class="val">{omega.toFixed(2)}</span>
    </div>
  </div>

  <p class="caption">
    Una <strong>1-forma</strong> no es una flecha: es un <span style="color:var(--geo)">peine de
    láminas</span>. Su valor sobre el <span style="color:var(--vec)">vector v</span> es el número de
    láminas que v <strong>atraviesa</strong> (en <span style="color:var(--vec)">naranja</span>), con
    signo. Arrastra v: girarlo paralelo a las láminas da ω(v)=0; cruzarlas deprisa da un
    valor grande. Arrastra el <span style="color:var(--geo)">gradiente</span> para apretar o aflojar el
    peine. Eso es <strong>df</strong>: las curvas de nivel de un mapa topográfico, donde juntas =
    pendiente fuerte.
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
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.7rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
