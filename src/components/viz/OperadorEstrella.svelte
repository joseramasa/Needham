<script>
  // El operador estrella de Hodge ⋆ en el plano euclídeo 2D lleva una 1-forma α
  // a su 1-forma PERPENDICULAR ⋆α: gira el peine de láminas 90°. Si el gradiente
  // de α es g=(a,b), el de ⋆α es (−b,a). Aplicar ⋆ dos veces gira 180°: ⋆⋆α=−α.

  const S = 400;
  const CX = S / 2,
    CY = S / 2;
  const SC = 46; // px por unidad

  let g = $state([1.0, 0.35]); // gradiente de la 1-forma α
  let dragging = $state(false);

  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  // gradiente de ⋆α: rotación 90°  (a,b) -> (-b,a)
  const gStar = $derived([-g[1], g[0]]);

  // construye el peine de láminas (líneas de nivel ⊥ al gradiente) de un vector dado
  function buildLines(grad) {
    const mag = Math.hypot(grad[0], grad[1]);
    if (mag < 1e-3) return [];
    const ux = grad[0] / mag,
      uy = grad[1] / mag; // dirección del gradiente
    const px = -uy,
      py = ux; // dirección de la lámina
    const ext = 7; // semilongitud de cada lámina (unidades)
    const kmax = Math.min(80, Math.ceil(mag * 6) + 1);
    const out = [];
    for (let k = -kmax; k <= kmax; k++) {
      const bx = (k / mag) * ux,
        by = (k / mag) * uy;
      const A = toPx([bx + px * ext, by + py * ext]);
      const B = toPx([bx - px * ext, by - py * ext]);
      out.push({ k, A, B });
    }
    return out;
  }

  const linesA = $derived(buildLines(g)); // peine de α
  const linesStar = $derived(buildLines(gStar)); // peine de ⋆α

  // ---- interacción: arrastrar el gradiente de α ----
  let svgEl;
  function pointer(e) {
    const r = svgEl.getBoundingClientRect();
    return fromPx(((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S);
  }
  function move(e) {
    if (!dragging) return;
    e.preventDefault();
    const p = pointer(e);
    g = [Math.max(-3.6, Math.min(3.6, p[0])), Math.max(-3.6, Math.min(3.6, p[1]))];
  }

  // botón "aplicar ⋆": gira α 90° (g -> (-b,a))
  function aplicarEstrella() {
    g = [-g[1], g[0]];
  }
  function reset() {
    g = [1.0, 0.35];
  }

  const gPx = $derived(toPx(g));
  const gStarPx = $derived(toPx(gStar));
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
    aria-label="El operador estrella de Hodge gira el peine de una 1-forma 90 grados"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <!-- láminas de ⋆α (dual, naranja) -->
    {#each linesStar as ln}
      <line
        x1={ln.A[0]}
        y1={ln.A[1]}
        x2={ln.B[0]}
        y2={ln.B[1]}
        stroke={ln.k === 0 ? '#ff7a59' : '#5a3a34'}
        stroke-width={ln.k === 0 ? 2.4 : 1.4}
        opacity="0.9"
      />
    {/each}

    <!-- láminas de α (azul) -->
    {#each linesA as ln}
      <line
        x1={ln.A[0]}
        y1={ln.A[1]}
        x2={ln.B[0]}
        y2={ln.B[1]}
        stroke={ln.k === 0 ? '#5fb6d6' : '#2f4a55'}
        stroke-width={ln.k === 0 ? 2.4 : 1.4}
        opacity="0.95"
      />
    {/each}

    <defs>
      <marker id="oe-a" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#5fb6d6" />
      </marker>
      <marker id="oe-s" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#ff7a59" />
      </marker>
    </defs>

    <!-- gradiente de ⋆α (naranja) -->
    <line x1={CX} y1={CY} x2={gStarPx[0]} y2={gStarPx[1]} stroke="#ff7a59" stroke-width="2.5" marker-end="url(#oe-s)" opacity="0.9" />
    <!-- gradiente de α (azul) -->
    <line x1={CX} y1={CY} x2={gPx[0]} y2={gPx[1]} stroke="#5fb6d6" stroke-width="2.5" marker-end="url(#oe-a)" />

    <!-- handle del gradiente de α -->
    <circle cx={gPx[0]} cy={gPx[1]} r="9" fill="#5fb6d6" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = true)} />
    <!-- marca del gradiente de ⋆α (no arrastrable) -->
    <circle cx={gStarPx[0]} cy={gStarPx[1]} r="6" fill="#ff7a59" stroke="#0d0b14" stroke-width="2" opacity="0.85" />
    <circle cx={CX} cy={CY} r="3" fill="#ece7df" />
  </svg>

  <div class="readout">
    <div class="metric">
      <span class="label" style="color:var(--geo)">α = (a, b)</span>
      <span class="val">({g[0].toFixed(2)}, {g[1].toFixed(2)})</span>
    </div>
    <div class="metric">
      <span class="label" style="color:var(--vec)">⋆α = (−b, a)</span>
      <span class="val">({gStar[0].toFixed(2)}, {gStar[1].toFixed(2)})</span>
    </div>
    <div class="metric hl">
      <span class="label">α · ⋆α (ortogonales)</span>
      <span class="val">{(g[0] * gStar[0] + g[1] * gStar[1]).toFixed(2)}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={aplicarEstrella}>aplicar ⋆ (gira 90°)</button>
    <button onclick={reset}>reiniciar</button>
    <span class="note">⋆⋆ = −1 &nbsp;(en 2D, sobre 1-formas)</span>
  </div>

  <p class="caption">
    El <strong>operador estrella de Hodge</strong> <span style="color:var(--brass-soft)">⋆</span>
    convierte una <span style="color:var(--geo)">1-forma α</span> en su
    <span style="color:var(--vec)">perpendicular ⋆α</span>: gira el peine de láminas 90°. Si el
    gradiente de α es <em>(a, b)</em>, el de ⋆α es <em>(−b, a)</em>. Arrastra el
    <span style="color:var(--geo)">gradiente azul</span> o pulsa «aplicar ⋆»: cada estrella rota el
    peine 90°, así que <strong>⋆⋆α = −α</strong> (media vuelta). ⋆ empareja direcciones con sus
    perpendiculares —en general, <em>p</em>-formas con <em>(n−p)</em>-formas: en 3D lleva el peine de
    planos de una 1-forma a los tubos de una 2-forma. Es lo que convierte <em>dx</em> en <em>dy</em>,
    define la <strong>forma de volumen</strong> y es la pieza que faltaba en Maxwell
    <em>d⋆F = J</em> (la corriente <em>J</em> vive del lado del ⋆). Sin <strong>métrica</strong> no
    hay ⋆: necesita saber qué es «perpendicular» y «unidad».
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
  .controls {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
    margin: 0.7rem 0.2rem 0.2rem;
  }
  .controls button {
    font-family: var(--font-sans);
    font-size: 0.82rem;
    color: var(--ink);
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 0.4rem 0.8rem;
    cursor: pointer;
  }
  .controls button:hover {
    border-color: var(--brass);
    color: var(--brass-soft);
  }
  .controls .note {
    font-family: var(--font-sans);
    font-size: 0.78rem;
    color: var(--ink-dim);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.7rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
