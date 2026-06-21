<script>
  // El método de las REFERENCIAS MÓVILES de Cartan: atamos un marco ortonormal
  // {e1, e2} a cada punto de una curva (e1 tangente, e2 normal). Al recorrerla,
  // el marco GIRA; el ritmo de giro respecto al arco es la FORMA DE CONEXIÓN
  // ω12 = dϑ/ds, que para una curva plana coincide con su curvatura geodésica
  // (= curvatura con signo).  κ = (x'y'' − y'x'') / |r'|³.
  import { onMount } from 'svelte';
  import { autoMotion } from '../../lib/motion';

  const S = 400;
  const CX = S / 2,
    CY = S / 2;
  const SC = 64; // px por unidad

  const A = 2.0; // semieje x de la elipse (fijo)
  let B = $state(1.2); // semieje y (slider)
  let t = $state(0.6); // parámetro del punto móvil
  let running = $state(autoMotion());

  const TAU = Math.PI * 2;
  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];

  // r(t) = (A cos t, B sin t) y sus derivadas
  const pt = $derived([A * Math.cos(t), B * Math.sin(t)]);
  const ptPx = $derived(toPx(pt));

  // velocidad r'(t) = (−A sin t, B cos t)
  const vel = $derived([-A * Math.sin(t), B * Math.cos(t)]);
  const speed = $derived(Math.hypot(vel[0], vel[1]));

  // marco ortonormal: e1 = tangente, e2 = normal (gira e1 +90°)
  const e1 = $derived([vel[0] / speed, vel[1] / speed]);
  const e2 = $derived([-e1[1], e1[0]]);

  // ángulo del marco ϑ = atan2(e1y, e1x)
  const theta = $derived(Math.atan2(e1[1], e1[0]));
  const thetaDeg = $derived(((theta * 180) / Math.PI + 360) % 360);

  // curvatura con signo κ = (x'y'' − y'x'')/|r'|³ ; aquí x'y''−y'x'' = A·B
  const kappa = $derived((A * B) / speed ** 3);

  // trazo de la elipse
  const path = $derived(buildPath());
  function buildPath() {
    let d = '';
    const N = 120;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU;
      const q = toPx([A * Math.cos(a), B * Math.sin(a)]);
      d += (i === 0 ? 'M' : 'L') + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ' ';
    }
    return d;
  }

  // extremos de las flechas del marco
  const L = 0.85; // longitud de los vectores del marco (unidades)
  const e1Px = $derived(toPx([pt[0] + e1[0] * L, pt[1] + e1[1] * L]));
  const e2Px = $derived(toPx([pt[0] + e2[0] * L, pt[1] + e2[1] * L]));

  // ---- animación: el punto recorre la elipse ----
  onMount(() => {
    let raf;
    function frame() {
      if (running) t = (t + 0.01) % TAU;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  });
</script>

<div class="viz">
  <svg viewBox={`0 0 ${S} ${S}`} class="board" role="img" aria-label="Marco móvil de Cartan sobre una elipse">
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <defs>
      <marker id="mm-e1" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#5fb6d6" />
      </marker>
      <marker id="mm-e2" markerWidth="9" markerHeight="9" refX="6" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#ff7a59" />
      </marker>
    </defs>

    <!-- curva -->
    <path d={path} fill="none" stroke="#6b6480" stroke-width="2" />

    <!-- marco ortonormal {e1, e2} en el punto -->
    <line x1={ptPx[0]} y1={ptPx[1]} x2={e1Px[0]} y2={e1Px[1]} stroke="#5fb6d6" stroke-width="3" marker-end="url(#mm-e1)" />
    <line x1={ptPx[0]} y1={ptPx[1]} x2={e2Px[0]} y2={e2Px[1]} stroke="#ff7a59" stroke-width="3" marker-end="url(#mm-e2)" />

    <!-- punto móvil -->
    <circle cx={ptPx[0]} cy={ptPx[1]} r="5.5" fill="#ece7df" stroke="#0d0b14" stroke-width="1.6" />
  </svg>

  <div class="controls">
    <label class="ctl">
      <span>Achatamiento (semieje y)</span>
      <input type="range" min="0.4" max="2.0" step="0.01" bind:value={B} />
    </label>
    <button class="toggle" onclick={() => (running = !running)}>
      {running ? '⏸ Pausar' : '▶ Animar'}
    </button>
  </div>

  <div class="readout">
    <div class="metric">
      <span class="label">ángulo del marco ϑ</span>
      <span class="val">{thetaDeg.toFixed(0)}°</span>
    </div>
    <div class="metric">
      <span class="label">rapidez |r′|</span>
      <span class="val">{speed.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">conexión ω₁₂ = dϑ/ds</span>
      <span class="val">{kappa.toFixed(2)}</span>
    </div>
  </div>

  <p class="caption">
    Cartan ata un <strong>marco ortonormal</strong> a cada punto —
    <span style="color:var(--geo)">e₁ tangente</span> y <span style="color:var(--vec)">e₂ normal</span> —
    y mide cómo <strong>gira</strong> al avanzar con las <strong>formas de conexión</strong> ω<sub>ij</sub>
    (que son 1-formas). Aquí el ritmo de giro del marco respecto al arco,
    <strong>ω₁₂ = dϑ/ds</strong>, es exactamente la <strong>curvatura geodésica</strong> de la curva: mira
    cómo crece donde la elipse se curva más. Toda la geometría diferencial —incluida la
    <strong>curvatura</strong>— se reescribe como ecuaciones entre estas formas, las <strong>ecuaciones
    estructurales de Cartan</strong>. Es el cierre del Acto V: la holonomía del Acto IV vuelve aquí
    convertida en formas.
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
    flex: 1 1 60%;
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
  .toggle {
    font-family: var(--font-sans);
    font-size: 0.78rem;
    background: var(--panel);
    color: var(--ink);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 0.4rem 0.8rem;
    cursor: pointer;
  }
  .toggle:hover {
    border-color: var(--brass);
  }
  .readout {
    display: flex;
    gap: 0.6rem;
    margin: 0.6rem 0.2rem 0.2rem;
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
