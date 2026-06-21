<script>
  // Cómo un habitante mide la curvatura: la circunferencia de un círculo de
  // radio intrínseco r se desvía de 2πr según C = 2πr(1 - K r²/6 + ...).
  // Exacto para curvatura constante: esfera 2π/√K·sin(√K r), hiperbólico sinh.

  let K = $state(1); // curvatura de Gauss (constante)
  let r = $state(1.2); // radio intrínseco
  let growing = $state(false);

  const RMAX = 2.0;

  function circumf(rr, k) {
    if (Math.abs(k) < 1e-6) return 2 * Math.PI * rr;
    if (k > 0) {
      const s = Math.sqrt(k);
      return ((2 * Math.PI) / s) * Math.sin(s * rr);
    }
    const s = Math.sqrt(-k);
    return ((2 * Math.PI) / s) * Math.sinh(s * rr);
  }
  function area(rr, k) {
    if (Math.abs(k) < 1e-6) return Math.PI * rr * rr;
    if (k > 0) {
      const s = Math.sqrt(k);
      return ((2 * Math.PI) / k) * (1 - Math.cos(s * rr));
    }
    const s = Math.sqrt(-k);
    return ((2 * Math.PI) / -k) * (Math.cosh(s * rr) - 1);
  }

  // ---- plot ----
  const W = 480,
    H = 300,
    PADL = 44,
    PADB = 34,
    PADT = 14,
    PADR = 12;
  const YMAX = 24;
  const px = (rr) => PADL + (rr / RMAX) * (W - PADL - PADR);
  const py = (L) => H - PADB - (Math.min(L, YMAX) / YMAX) * (H - PADT - PADB);

  function curve(k) {
    const pts = [];
    for (let i = 0; i <= 80; i++) {
      const rr = (i / 80) * RMAX;
      let L = circumf(rr, k);
      if (L < 0) L = 0;
      pts.push(`${i ? 'L' : 'M'}${px(rr).toFixed(1)} ${py(L).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  const pathEuclid = $derived(curve(0));
  const pathSphere = $derived(curve(1));
  const pathHyper = $derived(curve(-1));
  const pathActive = $derived(curve(K));

  const C = $derived(circumf(r, K));
  const Ce = $derived(2 * Math.PI * r);
  const deficit = $derived(Ce - C); // >0 esfera, <0 hiperbólico
  const Kest = $derived(r > 0.05 ? (3 * (Ce - C)) / (Math.PI * r * r * r) : K);
  const tipo = $derived(K > 0.03 ? 'Esférica' : K < -0.03 ? 'Hiperbólica' : 'Euclídea');
  const activeColor = $derived(K > 0.03 ? '#5fb6d6' : K < -0.03 ? '#ff7a59' : '#d9b46a');

  let raf;
  function loop() {
    raf = requestAnimationFrame(loop);
    if (growing) {
      r += 0.006;
      if (r >= RMAX) {
        r = RMAX;
        growing = false;
      }
    }
  }
  import { onMount } from 'svelte';
  onMount(() => {
    loop();
    return () => cancelAnimationFrame(raf);
  });
</script>

<div class="viz">
  <svg viewBox={`0 0 ${W} ${H}`} class="plot" role="img" aria-label="Circunferencia frente al radio">
    <!-- ejes -->
    <line x1={PADL} y1={H - PADB} x2={W - PADR} y2={H - PADB} stroke="#4a4668" />
    <line x1={PADL} y1={PADT} x2={PADL} y2={H - PADB} stroke="#4a4668" />
    <text x={(W + PADL) / 2} y={H - 6} fill="#837d74" font-size="12" text-anchor="middle">radio intrínseco r</text>
    <text x="12" y={PADT + 6} fill="#837d74" font-size="12">C</text>

    <!-- curvas de referencia -->
    <path d={pathSphere} fill="none" stroke="#5fb6d6" stroke-width="1" opacity="0.28" />
    <path d={pathHyper} fill="none" stroke="#ff7a59" stroke-width="1" opacity="0.28" />
    <path d={pathEuclid} fill="none" stroke="#d9b46a" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.7" />
    <text x={W - PADR} y={py(2 * Math.PI * RMAX) - 6} fill="#b7a062" font-size="11" text-anchor="end">2πr (plano)</text>

    <!-- curva activa -->
    <path d={pathActive} fill="none" stroke={activeColor} stroke-width="3" />

    <!-- marcador en r actual -->
    <line x1={px(r)} y1={PADT} x2={px(r)} y2={H - PADB} stroke="#ece7df" stroke-width="1" opacity="0.25" />
    <circle cx={px(r)} cy={py(C)} r="5" fill={activeColor} stroke="#0d0b14" stroke-width="1.5" />
    <circle cx={px(r)} cy={py(Ce)} r="3.5" fill="#d9b46a" />
  </svg>

  <div class="readout">
    <div class="metric">
      <span class="label">Circunferencia real</span>
      <span class="val">{C.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">Euclídea (2πr)</span>
      <span class="val">{Ce.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">{deficit >= 0 ? 'Déficit' : 'Exceso'} · K estimada</span>
      <span class="val">{Math.abs(deficit).toFixed(2)} · {Kest.toFixed(2)}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => ((r = 0.05), (growing = true))}>▶ Crecer círculo</button>
    <span class="presets">
      <button onclick={() => (K = 1)}>Esfera</button>
      <button onclick={() => (K = 0)}>Plano</button>
      <button onclick={() => (K = -1)}>Hiperbólico</button>
    </span>
    <label>
      Curvatura K
      <input type="range" min="-1" max="1" step="0.05" bind:value={K} />
    </label>
    <label>
      Radio r
      <input type="range" min="0.05" max={RMAX} step="0.01" bind:value={r} oninput={() => (growing = false)} />
    </label>
  </div>

  <p class="caption">
    Un habitante de la superficie no puede «ver» la curvatura desde fuera, pero sí
    <strong>medir círculos</strong>. Dibuja un círculo de radio <em>r</em> (distancia recorrida sobre
    la superficie) y mide su circunferencia. En la <span style="color:var(--geo)">esfera</span> sale
    <em>menos</em> de 2πr (déficit); en el <span style="color:var(--vec)">plano hiperbólico</span>,
    <em>más</em> (exceso). Del déficit deduce la curvatura: <strong>K ≈ 3(2πr − C)/(πr³)</strong>.
    Coincide con la K real para r pequeño; en r grande aparecen los términos de orden superior.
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
  .plot {
    width: 100%;
    display: block;
    background: #15121f;
    border-radius: 8px;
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
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-faint);
  }
  .metric .val {
    font-size: 1.4rem;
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
  .controls button {
    background: var(--curtain);
    color: var(--ink);
    border: none;
    padding: 0.4rem 0.85rem;
    border-radius: 6px;
    cursor: pointer;
    font-family: var(--font-sans);
    font-size: 0.82rem;
  }
  .controls button:hover {
    background: var(--curtain-bright);
  }
  .presets {
    display: inline-flex;
    gap: 0.35rem;
  }
  .presets button {
    background: var(--panel);
    padding: 0.35rem 0.6rem;
    font-size: 0.78rem;
  }
  .presets button:hover {
    background: var(--line);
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
