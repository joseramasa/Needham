<script>
  // El OPERADOR DE FORMA  S = −dN  (derivada del mapa de Gauss) es una
  // aplicación lineal AUTOADJUNTA del plano tangente. Sus autovalores son las
  // curvaturas principales κ₁, κ₂; sus autovectores, las direcciones
  // principales. det S = K (Gauss, ¡intrínseca!) y ½ traza S = H (media).
  // Aquí trabajamos directamente en el plano tangente (2D): construimos
  // S = R(θ₀)·diag(κ₁,κ₂)·R(θ₀)ᵀ y mostramos cómo transforma las direcciones.

  const S = 400;
  const CX = S / 2,
    CY = S / 2;
  const SC = 92; // px por unidad de curvatura

  let k1 = $state(0.9); // curvatura principal máxima
  let k2 = $state(-0.5); // curvatura principal mínima
  let th0 = $state(0.45); // ángulo de las direcciones principales (0..π)
  let dAng = $state(0.9); // ángulo del vector dirección arrastrable
  let dragging = $state(false);

  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  // --- matriz del operador en la base estándar: S = R·diag·Rᵀ (simétrica) ---
  const c = $derived(Math.cos(th0));
  const s = $derived(Math.sin(th0));
  const S11 = $derived(k1 * c * c + k2 * s * s);
  const S12 = $derived((k1 - k2) * c * s);
  const S21 = $derived(S12); // autoadjunta ⇒ S₂₁ = S₁₂
  const S22 = $derived(k1 * s * s + k2 * c * c);

  const apply = (v) => [S11 * v[0] + S12 * v[1], S21 * v[0] + S22 * v[1]];

  // --- invariantes ---
  const detS = $derived(S11 * S22 - S12 * S21); // = K = κ₁κ₂
  const trS = $derived(S11 + S22); // = κ₁ + κ₂
  const H = $derived(trS / 2);

  // --- direcciones principales (autovectores) ---
  const e1 = $derived([Math.cos(th0), Math.sin(th0)]);
  const e2 = $derived([-Math.sin(th0), Math.cos(th0)]);

  // --- vector dirección unitario d y su imagen S·d ---
  const d = $derived([Math.cos(dAng), Math.sin(dAng)]);
  const Sd = $derived(apply(d));
  // curvatura normal κ_n = d·(S·d) = κ₁cos²ψ + κ₂sin²ψ (Euler)
  const kn = $derived(d[0] * Sd[0] + d[1] * Sd[1]);
  const psi = $derived(dAng - th0); // ángulo respecto a la dirección principal e1

  // --- círculo unidad de direcciones (tenue) ---
  const unitCircle = $derived(samplePath((φ) => [Math.cos(φ), Math.sin(φ)]));
  // --- su imagen bajo S: la ELIPSE destacada ---
  const ellipse = $derived(samplePath((φ) => apply([Math.cos(φ), Math.sin(φ)])));

  function samplePath(fn, n = 96) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const p = toPx(fn((2 * Math.PI * i) / n));
      pts.push(`${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`);
    }
    return pts.join(' ') + ' Z';
  }

  // ejes principales = ejes de la elipse (longitudes signadas |κ₁|,|κ₂|)
  const ax1a = $derived(toPx([-k1 * e1[0], -k1 * e1[1]]));
  const ax1b = $derived(toPx([k1 * e1[0], k1 * e1[1]]));
  const ax2a = $derived(toPx([-k2 * e2[0], -k2 * e2[1]]));
  const ax2b = $derived(toPx([k2 * e2[0], k2 * e2[1]]));

  const dPx = $derived(toPx(d));
  const SdPx = $derived(toPx(Sd));

  // rejilla de fondo
  const grid = $derived(buildGrid());
  function buildGrid() {
    const out = [];
    for (let k = -2; k <= 2; k++) {
      out.push({ a: toPx([k, -2.1]), b: toPx([k, 2.1]) });
      out.push({ a: toPx([-2.1, k]), b: toPx([2.1, k]) });
    }
    return out;
  }

  // ---- interacción: arrastrar el vector dirección ----
  let svgEl;
  function pointer(e) {
    const r = svgEl.getBoundingClientRect();
    return fromPx(((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S);
  }
  function move(e) {
    if (!dragging) return;
    e.preventDefault();
    const p = pointer(e);
    if (Math.hypot(p[0], p[1]) > 1e-3) dAng = Math.atan2(p[1], p[0]);
  }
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
    aria-label="Operador de forma: imagen del círculo unidad como elipse"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <!-- rejilla -->
    {#each grid as ln}
      <line x1={ln.a[0]} y1={ln.a[1]} x2={ln.b[0]} y2={ln.b[1]} stroke="#262138" stroke-width="1" />
    {/each}
    <line x1={toPx([-2.1, 0])[0]} y1={CY} x2={toPx([2.1, 0])[0]} y2={CY} stroke="#3a3553" stroke-width="1.5" />
    <line x1={CX} y1={toPx([0, -2.1])[1]} x2={CX} y2={toPx([0, 2.1])[1]} stroke="#3a3553" stroke-width="1.5" />

    <defs>
      <marker id="of-vec" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#ff7a59" />
      </marker>
      <marker id="of-brass" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#d9b46a" />
      </marker>
    </defs>

    <!-- círculo unidad de direcciones (tenue) -->
    <path d={unitCircle} fill="none" stroke="#4a4663" stroke-width="1.4" stroke-dasharray="4 4" />

    <!-- imagen del círculo bajo S: la elipse (destacada) -->
    <path d={ellipse} fill="#5fb6d6" fill-opacity="0.10" stroke="#5fb6d6" stroke-width="2.2" />

    <!-- ejes principales de la elipse (direcciones principales) -->
    <line x1={ax1a[0]} y1={ax1a[1]} x2={ax1b[0]} y2={ax1b[1]} stroke="#d9b46a" stroke-width="1.4" stroke-opacity="0.75" stroke-dasharray="2 4" />
    <line x1={ax2a[0]} y1={ax2a[1]} x2={ax2b[0]} y2={ax2b[1]} stroke="#d9b46a" stroke-width="1.4" stroke-opacity="0.75" stroke-dasharray="2 4" />

    <!-- S·d (imagen del vector dirección): dorado -->
    <line x1={CX} y1={CY} x2={SdPx[0]} y2={SdPx[1]} stroke="#d9b46a" stroke-width="3" marker-end="url(#of-brass)" />
    <!-- vector dirección d (unitario): naranja -->
    <line x1={CX} y1={CY} x2={dPx[0]} y2={dPx[1]} stroke="#ff7a59" stroke-width="3" marker-end="url(#of-vec)" />

    <!-- handle arrastrable sobre el círculo unidad -->
    <circle cx={dPx[0]} cy={dPx[1]} r="9" fill="#ff7a59" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = true)} />
    <circle cx={CX} cy={CY} r="3" fill="#ece7df" />
  </svg>

  <div class="controls">
    <label>
      <span>κ₁ <em>{k1.toFixed(2)}</em></span>
      <input type="range" min="-1.5" max="1.5" step="0.05" bind:value={k1} />
    </label>
    <label>
      <span>κ₂ <em>{k2.toFixed(2)}</em></span>
      <input type="range" min="-1.5" max="1.5" step="0.05" bind:value={k2} />
    </label>
    <label>
      <span>θ₀ (dir. principal) <em>{((th0 * 180) / Math.PI).toFixed(0)}°</em></span>
      <input type="range" min="0" max={Math.PI} step="0.02" bind:value={th0} />
    </label>
  </div>

  <div class="readout">
    <div class="metric">
      <span class="label">κ₁ · κ₂</span>
      <span class="val">{(k1 * k2).toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">K = det S</span>
      <span class="val">{detS.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">H = ½ traza S</span>
      <span class="val">{H.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">κ_n (dirección actual)</span>
      <span class="val">{kn.toFixed(2)} <span class="sgn">ψ = {((psi * 180) / Math.PI).toFixed(0)}°</span></span>
    </div>
  </div>

  <div class="matrix">
    <span class="mlabel">S =</span>
    <span class="bracket">[</span>
    <span class="grid2">
      <span class="cell">{S11.toFixed(2)}</span>
      <span class="cell">{S12.toFixed(2)}</span>
      <span class="cell">{S21.toFixed(2)}</span>
      <span class="cell">{S22.toFixed(2)}</span>
    </span>
    <span class="bracket">]</span>
    <span class="sym">S₁₂ = S₂₁ ✓ (autoadjunta)</span>
  </div>

  <p class="caption">
    El <strong>operador de forma</strong> es la derivada del mapa de Gauss,
    <strong>S = −dN</strong>: una aplicación lineal <strong>autoadjunta</strong> del plano tangente.
    Sus <strong>autovalores</strong> son las <strong>curvaturas principales</strong>
    <span style="color:var(--brass)">κ₁, κ₂</span> y sus <strong>autovectores</strong> las
    <strong>direcciones principales</strong> (los <span style="color:var(--brass)">ejes punteados</span>).
    Toma el <span style="color:var(--geo)">círculo unidad</span> de direcciones: su imagen bajo S es
    una <span style="color:var(--geo)">elipse</span> cuyos semiejes valen |κ₁|, |κ₂| — la
    descomposición espectral (SVD geométrica) de la curvatura. Arrastra la
    <span style="color:var(--vec)">dirección d</span>: su imagen
    <span style="color:var(--brass)">S·d</span> y la <strong>curvatura normal</strong>
    κ_n = d·(S·d) = κ₁cos²ψ + κ₂sin²ψ (Euler) cambian con ella. Y dos milagros del determinante y la
    traza: <strong>det S = K</strong>, la curvatura de Gauss <em>intrínseca</em> (¡Theorema Egregium!),
    y <strong>½ traza S = H</strong>, la curvatura media.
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
    gap: 1.1rem;
    flex-wrap: wrap;
    margin: 0.9rem 0.2rem 0.2rem;
    font-family: var(--font-sans);
  }
  .controls label {
    flex: 1 1 28%;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.8rem;
    color: var(--ink-dim);
  }
  .controls label span {
    display: flex;
    justify-content: space-between;
  }
  .controls label em {
    font-style: normal;
    color: var(--brass-soft);
    font-weight: 700;
  }
  .controls input[type='range'] {
    width: 100%;
    accent-color: var(--brass);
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
    letter-spacing: 0.08em;
    color: var(--ink-faint);
  }
  .metric .val {
    font-size: 1.35rem;
    color: var(--brass-soft);
    font-weight: 700;
  }
  .metric .sgn {
    font-size: 0.78rem;
    color: var(--ink-dim);
    font-weight: 600;
  }
  .matrix {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin: 0.7rem 0.3rem 0.2rem;
    font-family: var(--font-sans);
    font-size: 0.9rem;
    color: var(--ink-dim);
    flex-wrap: wrap;
  }
  .matrix .mlabel {
    color: var(--ink);
    font-weight: 700;
  }
  .matrix .bracket {
    font-size: 2.6rem;
    color: var(--ink-faint);
    line-height: 1;
  }
  .matrix .grid2 {
    display: grid;
    grid-template-columns: repeat(2, 2.9rem);
    gap: 0.1rem 0.6rem;
  }
  .matrix .cell {
    text-align: right;
    color: var(--brass-soft);
    font-variant-numeric: tabular-nums;
  }
  .matrix .sym {
    margin-left: 0.6rem;
    font-size: 0.78rem;
    color: var(--ink-faint);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.7rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
