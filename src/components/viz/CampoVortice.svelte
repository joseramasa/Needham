<script>
  // La 1-forma «ángulo»  ω = dθ = (−y dx + x dy)/(x²+y²)  es el ejemplo
  // canónico de forma CERRADA (dω = 0) pero NO EXACTA en el plano agujereado
  // (ℝ²∖{0}). Su circulación alrededor de un lazo vale 2π si el lazo rodea el
  // origen y 0 si no: detecta el «agujero». Eso genera H¹_dR(ℝ²∖{0}) ≅ ℝ.
  import { onMount } from 'svelte';
  import { autoMotion } from '../../lib/motion';

  const S = 400;
  const CX = S / 2,
    CY = S / 2;
  const SC = 46; // px por unidad

  let center = $state([1.0, 0.4]); // centro del lazo (arrastrable)
  let radius = $state(2.2); // radio del lazo (slider)
  let dragging = $state(false);

  let t = $state(0); // parámetro del punto móvil ∈ [0, 2π)
  let acc = $state(0); // ángulo acumulado Δθ a lo largo del recorrido
  let running = $state(autoMotion());

  const TAU = Math.PI * 2;
  const toPx = (p) => [CX + p[0] * SC, CY - p[1] * SC];
  const fromPx = (x, y) => [(x - CX) / SC, -(y - CY) / SC];

  // ¿el origen queda dentro del lazo?
  const distOC = $derived(Math.hypot(center[0], center[1]));
  const inside = $derived(distOC < radius - 1e-6);
  const winding = $derived(inside ? 1 : 0);
  const circulation = $derived(winding * TAU);

  // color del lazo: dorado cuando encierra el origen (∮ω = 2π), gris si no
  const LOOP_IN = '#d8a25a'; // --brass-soft
  const LOOP_OUT = '#6b6480'; // gris apagado
  const loopCol = $derived(inside ? LOOP_IN : LOOP_OUT);

  // punto móvil sobre el lazo y su radio-vector desde el origen
  const pt = $derived([center[0] + radius * Math.cos(t), center[1] + radius * Math.sin(t)]);
  const ptPx = $derived(toPx(pt));

  // ---- campo vórtice  F = (−y, x)/(x²+y²)  como flechas normalizadas ----
  const arrows = $derived(buildArrows());
  function buildArrows() {
    const out = [];
    const L = 0.4; // longitud visible (unidades)
    for (let gx = -4; gx <= 4; gx++) {
      for (let gy = -4; gy <= 4; gy++) {
        const r = Math.hypot(gx, gy);
        if (r < 0.75) continue; // omite las muy cercanas a la singularidad
        const dx = -gy / r,
          dy = gx / r; // tangente unitaria (circula en sentido antihorario)
        const a = toPx([gx - dx * L * 0.5, gy - dy * L * 0.5]);
        const b = toPx([gx + dx * L * 0.5, gy + dy * L * 0.5]);
        out.push({ a, b, op: Math.min(0.55, 0.22 + 0.6 / r) });
      }
    }
    return out;
  }

  // ---- animación: el punto recorre el lazo y acumula Δθ ----
  function thetaAt(tt) {
    return Math.atan2(center[1] + radius * Math.sin(tt), center[0] + radius * Math.cos(tt));
  }
  function wrap(d) {
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return d;
  }
  onMount(() => {
    let raf;
    function frame() {
      if (running) {
        const dt = 0.014;
        let nt = t + dt;
        if (nt >= TAU) {
          nt -= TAU;
          acc = 0; // nueva vuelta: reinicia el contador
        } else {
          acc += wrap(thetaAt(nt) - thetaAt(t));
        }
        t = nt;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  });

  // ---- interacción: arrastrar el centro del lazo ----
  let svgEl;
  function pointer(e) {
    const r = svgEl.getBoundingClientRect();
    return fromPx(((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S);
  }
  function move(e) {
    if (!dragging) return;
    e.preventDefault();
    const p = pointer(e);
    center = [Math.max(-3.2, Math.min(3.2, p[0])), Math.max(-3.2, Math.min(3.2, p[1]))];
  }

  const centerPx = $derived(toPx(center));
  const oPx = toPx([0, 0]);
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
    aria-label="Campo vórtice y circulación de la 1-forma ángulo"
  >
    <rect x="0" y="0" width={S} height={S} fill="#15121f" />

    <defs>
      <marker id="cv-arrow" markerWidth="7" markerHeight="7" refX="5" refY="2.5" orient="auto">
        <path d="M0 0 L5 2.5 L0 5 z" fill="#5fb6d6" />
      </marker>
      <marker id="cv-ray" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto">
        <path d="M0 0 L5 3 L0 6 z" fill="#ece7df" />
      </marker>
    </defs>

    <!-- campo vórtice F = (−y, x)/(x²+y²) -->
    {#each arrows as ar}
      <line
        x1={ar.a[0]}
        y1={ar.a[1]}
        x2={ar.b[0]}
        y2={ar.b[1]}
        stroke="#5fb6d6"
        stroke-width="1.6"
        opacity={ar.op}
        marker-end="url(#cv-arrow)"
      />
    {/each}

    <!-- lazo cerrado -->
    <circle
      cx={centerPx[0]}
      cy={centerPx[1]}
      r={radius * SC}
      fill={loopCol}
      fill-opacity={inside ? 0.1 : 0.04}
      stroke={loopCol}
      stroke-width="3"
    />

    <!-- radio-vector desde el origen al punto móvil (su ángulo es θ) -->
    <line
      x1={oPx[0]}
      y1={oPx[1]}
      x2={ptPx[0]}
      y2={ptPx[1]}
      stroke="#ece7df"
      stroke-width="1.4"
      opacity="0.45"
      stroke-dasharray="3 4"
      marker-end="url(#cv-ray)"
    />

    <!-- punto móvil recorriendo el lazo -->
    <circle cx={ptPx[0]} cy={ptPx[1]} r="6" fill={loopCol} stroke="#0d0b14" stroke-width="1.6" />

    <!-- handle del centro del lazo -->
    <circle
      cx={centerPx[0]}
      cy={centerPx[1]}
      r="8"
      fill={loopCol}
      stroke="#0d0b14"
      stroke-width="2"
      style="cursor:grab"
      onpointerdown={() => (dragging = true)}
    />

    <!-- singularidad: el «agujero» en el origen -->
    <circle cx={oPx[0]} cy={oPx[1]} r="11" fill="none" stroke="#ff7a59" stroke-width="1.4" opacity="0.5" />
    <circle cx={oPx[0]} cy={oPx[1]} r="4.5" fill="#ff7a59" stroke="#0d0b14" stroke-width="1.5" />
  </svg>

  <div class="controls">
    <label class="ctl">
      <span>Radio del lazo</span>
      <input type="range" min="0.5" max="3.4" step="0.01" bind:value={radius} />
    </label>
    <button class="toggle" onclick={() => (running = !running)}>
      {running ? '⏸ Pausar' : '▶ Animar'}
    </button>
  </div>

  <div class="readout">
    <div class="metric">
      <span class="label">¿Origen dentro?</span>
      <span class="val" style:color={inside ? LOOP_IN : 'var(--vec)'}>{inside ? 'Sí' : 'No'}</span>
    </div>
    <div class="metric">
      <span class="label">Nº de vueltas</span>
      <span class="val">{winding}</span>
    </div>
    <div class="metric">
      <span class="label">Δθ acumulado</span>
      <span class="val">{acc.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">Circulación ∮ω</span>
      <span class="val">{circulation.toFixed(2)} <span class="sgn">{inside ? '= 2π' : '= 0'}</span></span>
    </div>
  </div>

  <p class="caption">
    El <span style="color:var(--geo)">campo vórtice</span>
    <strong>F = (−y, x)/(x²+y²)</strong> circula alrededor de una
    <span style="color:var(--vec)">singularidad</span> en el origen — el «agujero». La 1-forma
    <strong>ω = dθ = (−y dx + x dy)/(x²+y²)</strong> es <strong>cerrada</strong> (<strong>dω = 0</strong>)
    pero <strong>no exacta</strong>: no existe una función global <em>θ</em> bien definida, porque al dar
    una vuelta pega un salto de 2π. Arrastra el centro del lazo y mueve el radio: cuando encierra el
    origen, el punto móvil acumula <strong>Δθ → 2π</strong> y la
    <strong>circulación ∮ω = 2π</strong> (lazo <span style="color:var(--brass-soft)">dorado</span>);
    cuando lo deja fuera, Δθ vuelve a 0 y <strong>∮ω = 0</strong> (lazo
    <span style="color:#9a93ab">gris</span>). La circulación <em>detecta</em> el agujero: es
    <strong>topología</strong>, no cálculo. Esto genera el primer grupo de
    <strong>cohomología de De Rham</strong> del plano agujereado — y explica por qué «toda forma cerrada
    es exacta» solo vale según la forma del dominio.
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
