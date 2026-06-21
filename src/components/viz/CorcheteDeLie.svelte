<script>
  // El corchete de Lie [u,v] = L_u v mide el fallo en cerrar el paralelogramo
  // de flujos: fluir por u y luego por v NO lleva al mismo sitio que v y luego u.
  // El hueco entre ambos finales ≈ ε²·[u,v]. Es la llave del tensor de Riemann
  // (Needham 29.5.2: "closing the parallelogram with the vector commutator").

  const S = 420;
  const CX = S / 2,
    CY = S * 0.62;
  const SC = 78; // px por unidad

  const campos = {
    traslaciones: {
      nombre: 'Traslaciones (conmutan)',
      u: () => [1, 0],
      v: () => [0, 1],
    },
    cizalla: {
      nombre: 'Cizalla (no conmutan)',
      u: () => [1, 0],
      v: (x) => [0, x],
    },
    rotacion: {
      nombre: 'Traslación y rotación',
      u: () => [1, 0],
      v: (x, y) => [-y, x],
    },
  };

  let cual = $state('cizalla');
  let eps = $state(0.9);
  let base = $state([-0.35, -0.15]);
  let dragging = $state(false);

  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  const U = $derived(campos[cual].u);
  const V = $derived(campos[cual].v);

  // Flujo (RK4) del campo f durante tiempo T desde p; devuelve la polilínea.
  function flow(f, p, T, n = 48) {
    const h = T / n;
    let q = [...p];
    const path = [[...q]];
    const ev = (s) => f(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const k1 = ev(q);
      const k2 = ev([q[0] + (h / 2) * k1[0], q[1] + (h / 2) * k1[1]]);
      const k3 = ev([q[0] + (h / 2) * k2[0], q[1] + (h / 2) * k2[1]]);
      const k4 = ev([q[0] + h * k3[0], q[1] + h * k3[1]]);
      q = [
        q[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        q[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
      ];
      path.push([...q]);
    }
    return path;
  }

  // [u,v] = (u·∇)v − (v·∇)u, por diferencias finitas (vale para cualquier campo).
  function bracket(p, d = 1e-3) {
    const up = U(p[0], p[1]),
      vp = V(p[0], p[1]);
    const dd = (f, dir) => {
      const a = f(p[0] + d * dir[0], p[1] + d * dir[1]);
      const b = f(p[0] - d * dir[0], p[1] - d * dir[1]);
      return [(a[0] - b[0]) / (2 * d), (a[1] - b[1]) / (2 * d)];
    };
    const Dv = dd(V, up); // (u·∇)v
    const Du = dd(U, vp); // (v·∇)u
    return [Dv[0] - Du[0], Dv[1] - Du[1]];
  }

  // Rutas: A = u luego v ;  B = v luego u
  const pathAu = $derived(flow(U, base, eps));
  const pathAv = $derived(flow(V, pathAu[pathAu.length - 1], eps));
  const pathBv = $derived(flow(V, base, eps));
  const pathBu = $derived(flow(U, pathBv[pathBv.length - 1], eps));
  const P1 = $derived(pathAv[pathAv.length - 1]); // u→v
  const P2 = $derived(pathBu[pathBu.length - 1]); // v→u
  const gap = $derived([P1[0] - P2[0], P1[1] - P2[1]]);
  const gapMag = $derived(Math.hypot(gap[0], gap[1]));
  const brk = $derived(bracket(base));
  const brkMag = $derived(Math.hypot(brk[0], brk[1]));
  const pred = $derived(eps * eps * brkMag); // ε²·|[u,v]|

  function poly(path) {
    return path.map((p, i) => `${i ? 'L' : 'M'}${toPx(p).join(' ')}`).join(' ');
  }

  // campo de fondo (rejilla de flechas)
  function fieldArrows(f) {
    const out = [];
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const p = [i * 0.55, j * 0.55];
        const w = f(p[0], p[1]);
        const m = Math.hypot(w[0], w[1]) || 1;
        const a = toPx(p);
        const b = toPx([p[0] + (w[0] / m) * 0.18, p[1] + (w[1] / m) * 0.18]);
        out.push({ a, b });
      }
    return out;
  }
  const arrowsU = $derived(fieldArrows(U));
  const arrowsV = $derived(fieldArrows(V));

  let svgEl;
  function pointer(e) {
    const r = svgEl.getBoundingClientRect();
    return fromPx(((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S);
  }
  function move(e) {
    if (!dragging) return;
    e.preventDefault();
    const p = pointer(e);
    base = [Math.max(-1.6, Math.min(1.4, p[0])), Math.max(-1.4, Math.min(1.4, p[1]))];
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
    aria-label="Corchete de Lie: paralelogramo de flujos"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <!-- campos de fondo -->
    {#each arrowsU as a}
      <line x1={a.a[0]} y1={a.a[1]} x2={a.b[0]} y2={a.b[1]} stroke="#2f4a55" stroke-width="1.5" />
    {/each}
    {#each arrowsV as a}
      <line x1={a.a[0]} y1={a.a[1]} x2={a.b[0]} y2={a.b[1]} stroke="#5a3a34" stroke-width="1.5" />
    {/each}

    <!-- ruta A: u (azul) luego v (naranja) -->
    <path d={poly(pathAu)} fill="none" stroke="#5fb6d6" stroke-width="3" />
    <path d={poly(pathAv)} fill="none" stroke="#ff7a59" stroke-width="3" />
    <!-- ruta B: v (naranja) luego u (azul), más tenue -->
    <path d={poly(pathBv)} fill="none" stroke="#ff7a59" stroke-width="3" opacity="0.5" stroke-dasharray="5 4" />
    <path d={poly(pathBu)} fill="none" stroke="#5fb6d6" stroke-width="3" opacity="0.5" stroke-dasharray="5 4" />

    <!-- el hueco = [u,v] -->
    <line x1={toPx(P2)[0]} y1={toPx(P2)[1]} x2={toPx(P1)[0]} y2={toPx(P1)[1]} stroke="#d9b46a" stroke-width="3.5" />

    <!-- puntos -->
    <circle cx={toPx(P1)[0]} cy={toPx(P1)[1]} r="5" fill="#5fb6d6" />
    <circle cx={toPx(P2)[0]} cy={toPx(P2)[1]} r="5" fill="#ff7a59" />
    <circle cx={toPx(base)[0]} cy={toPx(base)[1]} r="8" fill="#ece7df" stroke="#0d0b14" stroke-width="2" style="cursor:grab" onpointerdown={() => (dragging = true)} />
  </svg>

  <div class="readout">
    <div class="metric">
      <span class="label">Hueco |P₁−P₂|</span>
      <span class="val">{gapMag.toFixed(3)}</span>
    </div>
    <div class="metric">
      <span class="label">ε²·|[u,v]|</span>
      <span class="val">{pred.toFixed(3)}</span>
    </div>
    <div class="metric hl">
      <span class="label">|[u,v]| = |L_u v|</span>
      <span class="val">{brkMag.toFixed(2)}</span>
    </div>
  </div>

  <div class="controls">
    <span class="presets">
      {#each Object.entries(campos) as [k, c]}
        <button class:active={cual === k} onclick={() => (cual = k)}>{c.nombre}</button>
      {/each}
    </span>
    <label>
      Paso ε
      <input type="range" min="0.15" max="1.1" step="0.01" bind:value={eps} />
    </label>
  </div>

  <p class="caption">
    Desde el punto <span style="color:var(--ink)">blanco</span>, sigue el flujo de
    <span style="color:var(--geo)">u</span> y luego el de <span style="color:var(--vec)">v</span>
    (líneas sólidas) → llegas a <span style="color:var(--geo)">P₁</span>. Al revés, primero v y luego u
    (discontinuas) → llegas a <span style="color:var(--vec)">P₂</span>. El
    <span style="color:var(--brass)">hueco</span> entre ambos <em>es</em> el corchete de Lie:
    <strong>los flujos no conmutan</strong>. Reduce ε y verás que el hueco ≈ ε²·[u,v]. Con campos que
    conmutan, el paralelogramo cierra y [u,v]=0.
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
    width: 130px;
    accent-color: var(--brass);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.6rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
