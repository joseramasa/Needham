<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // θ₀ = colatitud del lazo (paralelo) medida desde el polo norte (+y)
  let thetaDeg = $state(60);
  let playing = $state(autoMotion());
  let t = $state(0); // progreso del recorrido por el lazo [0,1]
  const speed = 0.0026;

  let container;
  let rebuildFn; // asignada en onMount; la usa el $effect

  const R = 1.4; // radio de la esfera de Bloch

  // Punto del lazo (paralelo) a colatitud θ y ángulo azimutal a
  function loopPoint(theta, a) {
    const st = Math.sin(theta);
    return new THREE.Vector3(R * st * Math.cos(a), R * Math.cos(theta), R * st * Math.sin(a));
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.2, 2.0, 4.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 9;

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.1);
    dir.position.set(5, 6, 4);
    scene.add(dir);

    // --- Esfera de Bloch ---
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(R, 64, 48),
      new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.72,
        shininess: 30,
        specular: 0x444466,
      })
    );
    scene.add(sphere);

    // --- Retícula lat/long tenue ---
    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.45 });
    const grid = new THREE.Group();
    for (let k = 1; k < 6; k++) {
      const lat = (Math.PI * k) / 6 - Math.PI / 2;
      const r = R * Math.cos(lat);
      const y = R * Math.sin(lat);
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = (2 * Math.PI * i) / 64;
        pts.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
      }
      grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
    }
    for (let k = 0; k < 8; k++) {
      const lon = (Math.PI * k) / 4;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (Math.PI * i) / 48 - Math.PI / 2;
        pts.push(
          new THREE.Vector3(R * Math.cos(a) * Math.cos(lon), R * Math.sin(a), R * Math.cos(a) * Math.sin(lon))
        );
      }
      grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
    }
    scene.add(grid);

    // --- Eje +y (polo de la esfera de Bloch) ---
    const axis = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -R * 1.18, 0),
        new THREE.Vector3(0, R * 1.18, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0x6f6a88, transparent: true, opacity: 0.7 })
    );
    scene.add(axis);

    // --- Casquete encerrado por el lazo (ángulo sólido Ω) ---
    let cap = null;
    const capMat = new THREE.MeshPhongMaterial({
      color: 0xa8324a,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    });
    function rebuildCap(theta) {
      if (cap) {
        cap.geometry.dispose();
        scene.remove(cap);
      }
      // thetaStart=0 (polo norte) → thetaLength=θ : casquete por encima del paralelo
      const g = new THREE.SphereGeometry(R * 1.004, 64, 32, 0, Math.PI * 2, 0, theta);
      cap = new THREE.Mesh(g, capMat);
      scene.add(cap);
    }

    // --- Lazo (paralelo a colatitud θ) ---
    let loop = null;
    const loopMat = new THREE.LineBasicMaterial({ color: 0x5fb6d6, linewidth: 2 });
    function rebuildLoop(theta) {
      if (loop) {
        loop.geometry.dispose();
        scene.remove(loop);
      }
      const pts = [];
      for (let i = 0; i <= 128; i++) {
        pts.push(loopPoint(theta, (2 * Math.PI * i) / 128));
      }
      loop = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), loopMat);
      scene.add(loop);
    }

    // --- Estado que recorre el lazo: vector de Bloch + punto ---
    const stateVec = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: 0xff7a59 })
    );
    scene.add(stateVec);

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff7a59 })
    );
    scene.add(dot);

    function rebuild(theta) {
      rebuildCap(theta);
      rebuildLoop(theta);
    }
    rebuild((thetaDeg * Math.PI) / 180);
    rebuildFn = rebuild;

    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (playing) {
        t += speed;
        if (t > 1) t -= 1;
      }
      const theta = (thetaDeg * Math.PI) / 180;
      const p = loopPoint(theta, 2 * Math.PI * t);
      dot.position.copy(p);
      stateVec.geometry.setFromPoints([new THREE.Vector3(0, 0, 0), p]);
      controls.update();
      renderer.render(scene, camera);
    }
    frame();

    function onResize() {
      const nw = container.clientWidth;
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, h);
    }
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  // Reconstruir lazo y casquete al cambiar θ₀ (tras el montaje)
  $effect(() => {
    rebuildFn?.((thetaDeg * Math.PI) / 180);
  });

  // --- Lecturas ---
  const theta = $derived((thetaDeg * Math.PI) / 180);
  const omega = $derived(2 * Math.PI * (1 - Math.cos(theta))); // ángulo sólido (sr)
  const gamma = $derived(-Math.PI * (1 - Math.cos(theta))); // fase de Berry (rad) = −Ω/2
  const gammaDeg = $derived((gamma * 180) / Math.PI);

  // --- Reloj de fase (SVG overlay) ---
  const CX = 56, CY = 56, RC = 42, HL = 38;
  // fase acumulada hasta el progreso t (completa γ tras una vuelta)
  const phaseNow = $derived(gamma * t);
  // punta de la manecilla: ángulo 0 apunta arriba (12 en punto)
  const handX = $derived(CX + HL * Math.sin(phaseNow));
  const handY = $derived(CY - HL * Math.cos(phaseNow));
  // arco barrido (muestreado, robusto frente a banderas de SVG arc)
  const sweep = $derived.by(() => {
    const n = 48;
    let d = `M ${CX} ${CY - RC}`;
    for (let i = 1; i <= n; i++) {
      const a = (phaseNow * i) / n;
      d += ` L ${(CX + RC * Math.sin(a)).toFixed(2)} ${(CY - RC * Math.cos(a)).toFixed(2)}`;
    }
    return d;
  });
</script>

<div class="viz">
  <div class="stage">
    <div class="canvas" bind:this={container}></div>
    <div class="clock" aria-hidden="true">
      <svg viewBox="0 0 112 112" width="112" height="112">
        <circle cx={CX} cy={CY} r={RC} fill="none" stroke="var(--line)" stroke-width="1.5" />
        <!-- marca de las 12 (fase 0) -->
        <line x1={CX} y1={CY - RC} x2={CX} y2={CY - RC + 6} stroke="var(--ink-faint)" stroke-width="1.5" />
        <!-- sector de fase barrida -->
        <path d={sweep} fill="none" stroke="var(--geo)" stroke-width="3" stroke-linecap="round" />
        <!-- manecilla -->
        <line x1={CX} y1={CY} x2={handX} y2={handY} stroke="var(--vec)" stroke-width="2.5" stroke-linecap="round" />
        <circle cx={CX} cy={CY} r="3" fill="var(--vec)" />
      </svg>
      <span class="clock-cap">fase γ</span>
    </div>
  </div>

  <div class="readout">
    <div class="metric">
      <span class="label">Colatitud θ₀</span>
      <span class="val">{thetaDeg}°</span>
    </div>
    <div class="metric">
      <span class="label">Ángulo sólido Ω</span>
      <span class="val">{omega.toFixed(2)} sr</span>
      <span class="sub">{(omega / (4 * Math.PI)).toFixed(3)} · 4π</span>
    </div>
    <div class="metric hl">
      <span class="label">Fase de Berry γ = −Ω/2</span>
      <span class="val">{gamma.toFixed(2)} rad</span>
      <span class="sub">{gammaDeg.toFixed(0)}°</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Reproducir'}</button>
    <button onclick={() => (t = 0)}>↺ Reiniciar</button>
    <label>
      Recorrido
      <input type="range" min="0" max="1" step="0.001" bind:value={t} oninput={() => (playing = false)} />
    </label>
    <label>
      Colatitud θ₀
      <input type="range" min="20" max="160" step="1" bind:value={thetaDeg} />
    </label>
  </div>

  <p class="caption">
    El estado cuántico (<span style="color:var(--vec)">punto naranja</span>) recorre un
    <span style="color:var(--geo)">lazo cerrado</span> sobre la esfera de Bloch. Al volver al origen no
    regresa idéntico: arrastra una <strong>fase geométrica</strong> γ —la
    <strong>holonomía</strong> (Acto IV) del transporte de estados cuánticos—. El
    <span style="color:var(--vec)">reloj de fase</span> la va acumulando y cierra en γ tras una vuelta.
    Su valor es <strong>γ = −½ · Ω</strong>, donde Ω es el ángulo sólido del
    <span style="color:var(--curtain-bright)">casquete encerrado</span>: la misma ley
    «holonomía = área encerrada» del triángulo geodésico. Geometría y cuántica, el mismo Gauss–Bonnet.
    Arrastra para rotar.
  </p>
</div>

<style>
  .viz {
    margin: 2rem 0;
    background: var(--bg-soft);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 0.6rem;
  }
  .stage {
    position: relative;
  }
  .canvas {
    width: 100%;
    height: 440px;
    border-radius: 8px;
    overflow: hidden;
    cursor: grab;
  }
  .canvas:active {
    cursor: grabbing;
  }
  .clock {
    position: absolute;
    top: 0.6rem;
    right: 0.6rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
    background: rgba(20, 18, 30, 0.55);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0.4rem 0.4rem 0.3rem;
    pointer-events: none;
    backdrop-filter: blur(2px);
  }
  .clock-cap {
    font-family: var(--font-sans);
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--ink-faint);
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
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--ink-faint);
  }
  .metric .val {
    font-size: 1.5rem;
    color: var(--brass-soft);
    font-weight: 700;
  }
  .metric .sub {
    display: block;
    font-size: 0.72rem;
    color: var(--ink-dim);
    margin-top: 0.05rem;
  }
  .controls {
    display: flex;
    gap: 0.8rem;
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
    width: 140px;
    accent-color: var(--brass);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.4rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
