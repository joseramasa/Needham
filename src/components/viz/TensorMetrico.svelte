<script>
  // El tensor MÉTRICO g convierte un VECTOR en una 1-FORMA («bajar el índice»).
  // Dado v, la 1-forma asociada es g(v,·), cuyo vector gradiente es g·v =
  // (a·vx, b·vy) para la métrica diagonal g = diag(a,b). La 1-forma se dibuja
  // como un peine de láminas perpendiculares a ese gradiente (densidad ∝ |g·v|).
  // Con la métrica euclídea (a=b=1) el peine es perpendicular a v; con otra
  // métrica deja de serlo: la identificación vector↔1-forma DEPENDE de g.

  const S = 400;
  const CX = S / 2,
    CY = S / 2;
  const SC = 46; // px por unidad

  let v = $state([1.7, 1.1]); // el vector (arrastrable)
  let a = $state(1.0); // métrica g = diag(a, b)
  let b = $state(1.0);
  let dragging = $state(false);

  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  // gradiente de la 1-forma asociada:  g·v = (a·vx, b·vy)
  const gv = $derived([a * v[0], b * v[1]]);

  // ¿el peine es perpendicular a v? lo es solo si a = b
  const euclid = $derived(Math.abs(a - b) < 1e-9);

  // láminas de nivel  (g·v)·x = k  (k entero) — peine de la 1-forma
  const lines = $derived(buildLines());
  function buildLines() {
    const mag = Math.hypot(gv[0], gv[1]);
    if (mag < 1e-3) return [];
    const ux = gv[0] / mag,
      uy = gv[1] / mag; // dirección del gradiente
    const px = -uy,
      py = ux; // dirección de la lámina (perpendicular al gradiente)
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

  // ángulo (agudo) entre v y la lámina del peine (perpendicular a g·v):
  // vale 90° si la métrica es euclídea, y se aparta de 90° en caso contrario.
  const angDeg = $derived(angleVsLeaf());
  function angleVsLeaf() {
    const dir = [-gv[1], gv[0]]; // dirección de la lámina (⟂ al gradiente g·v)
    const d = v[0] * dir[0] + v[1] * dir[1];
    const m = Math.hypot(v[0], v[1]) * Math.hypot(dir[0], dir[1]);
    if (m < 1e-6) return 90;
    return (Math.acos(Math.min(1, Math.abs(d) / m)) * 180) / Math.PI;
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
    v = [Math.max(-3.4, Math.min(3.4, p[0])), Math.max(-3.4, Math.min(3.4, p[1]))];
  }

  const vPx = $derived(toPx(v));
  const gvPx = $derived(toPx(gv));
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
    aria-label="El tensor métrico convierte un vector en una 1-forma"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <defs>
      <marker id="tm-v" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#ff7a59" />
      </marker>
      <marker id="tm-g" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#5fb6d6" />
      </marker>
    </defs>

    <!-- peine de la 1-forma g(v,·) -->
    {#each lines as ln}
      <line
        x1={ln.A[0]}
        y1={ln.A[1]}
        x2={ln.B[0]}
        y2={ln.B[1]}
        stroke={ln.k === 0 ? '#9b8bc0' : '#3a3553'}
        stroke-width={ln.k === 0 ? 2 : 1.3}
      />
    {/each}

    <!-- vector v -->
    <line x1={CX} y1={CY} x2={vPx[0]} y2={vPx[1]} stroke="#ff7a59" stroke-width="3" marker-end="url(#tm-v)" />
    <!-- gradiente g·v de la 1-forma asociada -->
    <line x1={CX} y1={CY} x2={gvPx[0]} y2={gvPx[1]} stroke="#5fb6d6" stroke-width="2.5" marker-end="url(#tm-g)" opacity="0.9" />

    <!-- handle del vector -->
    <circle cx={vPx[0]} cy={vPx[1]} r="9" fill="#ff7a59" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = true)} />
    <circle cx={CX} cy={CY} r="3" fill="#ece7df" />
  </svg>

  <div class="controls">
    <label class="ctl">
      <span>Métrica a (eje x)</span>
      <input type="range" min="0.4" max="2.5" step="0.01" bind:value={a} />
    </label>
    <label class="ctl">
      <span>Métrica b (eje y)</span>
      <input type="range" min="0.4" max="2.5" step="0.01" bind:value={b} />
    </label>
  </div>

  <div class="readout">
    <div class="metric">
      <span class="label" style="color:var(--vec)">vector v</span>
      <span class="val">({v[0].toFixed(1)}, {v[1].toFixed(1)})</span>
    </div>
    <div class="metric">
      <span class="label">métrica g = diag</span>
      <span class="val">({a.toFixed(1)}, {b.toFixed(1)})</span>
    </div>
    <div class="metric">
      <span class="label" style="color:var(--geo)">g·v = (a·vx, b·vy)</span>
      <span class="val">({gv[0].toFixed(1)}, {gv[1].toFixed(1)})</span>
    </div>
    <div class="metric hl">
      <span class="label">ángulo v ↔ peine</span>
      <span class="val">{angDeg.toFixed(0)}° <span class="sgn">{euclid ? '⟂' : '≠ 90°'}</span></span>
    </div>
  </div>

  <p class="caption">
    Un <strong>tensor</strong> se clasifica por su <strong>valencia</strong>: cuántos
    <span style="color:var(--vec)">vectores</span> y <span style="color:var(--geo)">1-formas</span>
    devora. El <strong>tensor métrico g</strong> es un tensor (0,2): come dos vectores y da un número,
    el producto escalar <strong>v·w = g(v,w)</strong>. Usado con un solo vector,
    <strong>g(v,·)</strong> convierte el <span style="color:var(--vec)">vector v</span> en una
    <strong>1-forma</strong> —dibujada como su <span style="color:var(--geo)">peine de láminas</span>—:
    eso es <strong>bajar el índice</strong>. Su gradiente es <strong>g·v = (a·vx, b·vy)</strong>.
    Con la métrica <strong>euclídea</strong> (a = b) el peine es <strong>perpendicular a v</strong> e
    identificamos vector y 1-forma «gratis». Mueve los <em>sliders</em>: con otra métrica el peine
    <strong>ya no es perpendicular</strong> a v —la identificación <em>depende</em> de la métrica—. El
    inverso <strong>g⁻¹</strong> hace lo contrario: <strong>subir el índice</strong> (1-forma → vector).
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
  .controls {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    margin: 0.8rem 0.3rem 0.2rem;
    flex-wrap: wrap;
  }
  .ctl {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1 1 45%;
    font-family: var(--font-sans);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-faint);
  }
  .ctl input[type='range'] {
    flex: 1 1 auto;
    accent-color: var(--brass);
  }
  .readout {
    display: flex;
    gap: 0.6rem;
    margin: 0.6rem 0.2rem 0.2rem;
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
