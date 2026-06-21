<script>
  // Umlaufsatz de Hopf (teorema del índice de la tangente):
  // para TODA curva cerrada simple del plano, ∮ κ ds = 2π.
  // 100% SVG: no necesita Three.js.
  import { onMount } from 'svelte';
  import { autoMotion } from '../../lib/motion';

  const W = 760;
  const H = 380;
  const CXL = 195, CYL = 190; // centro del panel de la curva
  const SC = 92; // escala px de la curva
  const CXR = 575, CYR = 190; // centro del mapa de Gauss
  const RG = 120; // radio del círculo unidad (mapa de Gauss)
  const N = 720; // muestras

  let amp = $state(0.45); // amplitud a  (curva r = 1 + a·cos(kφ))
  let lobes = $state(3); // nº de lóbulos k
  let playing = $state(autoMotion());
  let idx = $state(0); // muestra actual

  // Construye la curva, sus tangentes y el giro acumulado del tangente.
  function buildCurve(a, k) {
    const pts = []; // posición en px (panel izquierdo)
    const tan = []; // tangente unitaria en px (y hacia abajo)
    const gauss = []; // punta del tangente sobre el círculo unidad (px)
    const turn = []; // ángulo girado acumulado (rad)
    let prev = 0;
    let acc = 0;
    for (let i = 0; i <= N; i++) {
      const phi = (2 * Math.PI * i) / N;
      const r = 1 + a * Math.cos(k * phi);
      const rp = -a * k * Math.sin(k * phi);
      const x = r * Math.cos(phi);
      const y = r * Math.sin(phi);
      // derivada respecto a φ (coords matemáticas, y hacia arriba)
      const dx = rp * Math.cos(phi) - r * Math.sin(phi);
      const dy = rp * Math.sin(phi) + r * Math.cos(phi);
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len, ty = dy / len;
      pts.push([CXL + SC * x, CYL - SC * y]);
      tan.push([tx, -ty]); // a px (y hacia abajo)
      gauss.push([CXR + RG * tx, CYR - RG * ty]);
      // giro acumulado del ángulo del tangente (sin saltos)
      const ang = Math.atan2(dy, dx);
      if (i === 0) {
        prev = ang;
      } else {
        let d = ang - prev;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        acc += d;
        prev = ang;
      }
      turn.push(acc);
    }
    return { pts, tan, gauss, turn };
  }

  const curve = $derived(buildCurve(amp, lobes));
  const dPath = $derived(
    curve.pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ' Z'
  );
  // arco trazado en el mapa de Gauss hasta el punto actual
  const gaussTraced = $derived(
    curve.gauss
      .slice(0, idx + 1)
      .map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
      .join(' ')
  );

  const turnDeg = $derived(Math.round((curve.turn[Math.min(idx, N)] * 180) / Math.PI));
  const dotPos = $derived(curve.pts[Math.min(idx, N)]);
  const tanPx = $derived(curve.tan[Math.min(idx, N)]);
  const gaussTip = $derived(curve.gauss[Math.min(idx, N)]);

  const TANLEN = 48;

  onMount(() => {
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (playing) {
        idx = idx + 3;
        if (idx > N) idx = 0;
      }
    }
    frame();
    return () => cancelAnimationFrame(raf);
  });

  function reset() {
    idx = 0;
  }
</script>

<svg viewBox={`0 0 ${W} ${H}`} class="board" role="img" aria-label="Umlaufsatz: giro total del tangente">
  <!-- etiquetas -->
  <text x={CXL} y="28" class="title">La curva cerrada</text>
  <text x={CXR} y="28" class="title">Mapa de Gauss del tangente</text>

  <!-- panel izquierdo: la curva -->
  <path d={dPath} fill="rgba(95,182,214,0.06)" stroke="var(--geo)" stroke-width="2.5" />

  <!-- punto + tangente -->
  {#if dotPos && tanPx}
    <line
      x1={dotPos[0]}
      y1={dotPos[1]}
      x2={dotPos[0] + TANLEN * tanPx[0]}
      y2={dotPos[1] + TANLEN * tanPx[1]}
      stroke="var(--vec)"
      stroke-width="3"
      stroke-linecap="round"
    />
    <circle cx={dotPos[0]} cy={dotPos[1]} r="6" fill="var(--vec)" stroke="#0d0b14" stroke-width="2" />
  {/if}

  <!-- panel derecho: círculo unidad (mapa de Gauss) -->
  <circle cx={CXR} cy={CYR} r={RG} fill="#15121f" stroke="#33304a" stroke-width="1.5" />
  <line x1={CXR - RG} y1={CYR} x2={CXR + RG} y2={CYR} stroke="#2a2740" stroke-width="1" />
  <line x1={CXR} y1={CYR - RG} x2={CXR} y2={CYR + RG} stroke="#2a2740" stroke-width="1" />

  <!-- arco trazado por la punta del tangente unitario -->
  <path d={gaussTraced} fill="none" stroke="var(--brass)" stroke-width="3" stroke-linecap="round" />

  {#if gaussTip && tanPx}
    <line x1={CXR} y1={CYR} x2={gaussTip[0]} y2={gaussTip[1]} stroke="var(--vec)" stroke-width="2.5" />
    <circle cx={gaussTip[0]} cy={gaussTip[1]} r="6" fill="var(--vec)" stroke="#0d0b14" stroke-width="2" />
  {/if}
</svg>

<div class="readout">
  <div class="metric">
    <span class="label">Ángulo girado</span>
    <span class="val">{turnDeg}°</span>
  </div>
  <div class="metric hl">
    <span class="label">Total de una vuelta</span>
    <span class="val">= 360°</span>
  </div>
</div>

<div class="controls">
  <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Reproducir'}</button>
  <button onclick={reset}>↺ Reiniciar</button>
  <label>
    Recorrido
    <input type="range" min="0" max={N} step="1" bind:value={idx} oninput={() => (playing = false)} />
  </label>
  <label>
    Amplitud a
    <input type="range" min="0" max="0.85" step="0.01" bind:value={amp} />
  </label>
  <label>
    Lóbulos k
    <input type="range" min="1" max="6" step="1" bind:value={lobes} />
  </label>
</div>

<p class="caption">
  Un punto recorre una <span style="color:var(--geo)">curva cerrada simple</span> arbitraria con su
  <span style="color:var(--vec)">vector tangente</span>. A la derecha, la punta del tangente unitario
  vive en el círculo unidad: al completar la curva, da <strong>exactamente una vuelta</strong>. Deforma
  la curva con los deslizadores (amplitud y lóbulos) —da igual lo retorcida que sea: el ángulo total
  girado por el tangente, <strong>∮ κ ds, vale siempre 360° = 2π</strong>. Ese es el
  <strong>Umlaufsatz</strong> de Hopf, la semilla del teorema de Gauss–Bonnet.
</p>

<style>
  .board {
    width: 100%;
    max-width: 760px;
    display: block;
    margin: 1.4rem auto 0.6rem;
    touch-action: none;
  }
  .title {
    fill: var(--ink-faint);
    font-family: var(--font-sans);
    font-size: 13px;
    text-anchor: middle;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .readout {
    display: flex;
    gap: 0.6rem;
    margin: 0.4rem 0.2rem 0.2rem;
    flex-wrap: wrap;
  }
  .metric {
    flex: 1 1 40%;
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
    width: 120px;
    accent-color: var(--brass);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.4rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
