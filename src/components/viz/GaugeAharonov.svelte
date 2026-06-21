<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  // Φ en unidades de 2π: phiTurns=1 ⇒ Φ=2π ⇒ una vuelta completa de la fase.
  let phiTurns = $state(0.5);
  let radius = $state(1.4); // radio del lazo
  let cx = $state(0); // centro del lazo (plano x,z)
  let cz = $state(0);
  let playing = $state(autoMotion());
  let t = $state(0); // progreso del recorrido [0,1]
  let accPhaseDeg = $state(0); // fase acumulada actual (grados)
  const speed = 0.0026;

  let container;
  let rebuildLoopFn; // asignada en onMount

  // --- Lecturas derivadas ---
  let dist = $derived(Math.hypot(cx, cz)); // distancia origen → centro del lazo
  let encloses = $derived(dist < radius); // ¿el solenoide queda dentro?
  let holonomyDeg = $derived(encloses ? Math.round(phiTurns * 360) : 0); // ∮A
  let holonomyTurns = $derived(encloses ? phiTurns : 0);

  // Ángulo del punto del lazo (parámetro frac∈[0,1]) visto desde el origen (vórtice).
  function thetaAt(frac) {
    const s = 2 * Math.PI * frac;
    const px = cx + radius * Math.cos(s);
    const pz = cz + radius * Math.sin(s);
    return Math.atan2(pz, px);
  }

  // Ángulo barrido alrededor del origen entre 0 y frac (desenrollado, robusto).
  // ∮A = (Φ/2π)·∮dθ ; aquí integramos dθ a lo largo del camino.
  function sweptAngle(frac) {
    const N = Math.max(2, Math.ceil(frac * 160));
    let prev = thetaAt(0);
    let acc = 0;
    for (let i = 1; i <= N; i++) {
      const th = thetaAt((frac * i) / N);
      let d = th - prev;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      acc += d;
      prev = th;
    }
    return acc;
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.6, 4.0, 5.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3.5;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.49;

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dir.position.set(5, 8, 4);
    scene.add(dir);

    // --- Plano base + rejilla tenue (coordenadas x,z en y=0) ---
    const EXT = 3.2;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * EXT, 2 * EXT),
      new THREE.MeshBasicMaterial({ color: 0x1d1b30, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.01;
    scene.add(plane);

    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.45 });
    const grid = new THREE.Group();
    const STEP = 0.4;
    for (let v = -EXT; v <= EXT + 1e-6; v += STEP) {
      grid.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(v, 0, -EXT),
            new THREE.Vector3(v, 0, EXT),
          ]),
          gridMat
        )
      );
      grid.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-EXT, 0, v),
            new THREE.Vector3(EXT, 0, v),
          ]),
          gridMat
        )
      );
    }
    scene.add(grid);

    // --- Solenoide: cilindro vertical delgado en el origen, "lleva" el flujo Φ ---
    const solenoid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 2.6, 24),
      new THREE.MeshPhongMaterial({ color: 0xa8324a, emissive: 0x6e2238, shininess: 40 })
    );
    solenoid.position.y = 1.3;
    scene.add(solenoid);
    // base luminosa del solenoide
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xd1556f })
    );
    scene.add(cap);

    // --- Lazo cerrado (circunferencia en el plano) ---
    const loopMat = new THREE.LineBasicMaterial({ color: 0x5fb6d6 });
    const loop = new THREE.Line(new THREE.BufferGeometry(), loopMat);
    scene.add(loop);

    // marcador del centro (arrastrable)
    const handle = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xc9a24a })
    );
    scene.add(handle);

    function rebuildLoop() {
      const pts = [];
      for (let i = 0; i <= 128; i++) {
        const s = (2 * Math.PI * i) / 128;
        pts.push(new THREE.Vector3(cx + radius * Math.cos(s), 0.012, cz + radius * Math.sin(s)));
      }
      loop.geometry.dispose();
      loop.geometry = new THREE.BufferGeometry().setFromPoints(pts);
      // color según encierre: cian (holonomía Φ) vs gris apagado (0)
      loopMat.color.setHex(Math.hypot(cx, cz) < radius ? 0x5fb6d6 : 0x6a6a7a);
    }
    rebuildLoop();
    rebuildLoopFn = rebuildLoop;

    // --- La fibra: flecha de fase U(1) sobre la partícula ---
    const ARROW = 0.62;
    const phaseArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0.55, 0),
      ARROW,
      0xff7a59,
      0.2,
      0.12
    );
    scene.add(phaseArrow);

    // tallo vertical partícula → flecha
    const stemMat = new THREE.LineBasicMaterial({ color: 0xffd2c4, transparent: true, opacity: 0.6 });
    const stem = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(), new THREE.Vector3(),
    ]), stemMat);
    scene.add(stem);

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff7a59 })
    );
    scene.add(dot);

    // --- Arrastre del centro del lazo sobre el plano ---
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let dragging = false;
    function toNdc(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }
    function hitPlane() {
      ray.setFromCamera(ndc, camera);
      const p = new THREE.Vector3();
      return ray.ray.intersectPlane(planeY, p) ? p : null;
    }
    function onDown(e) {
      toNdc(e);
      const p = hitPlane();
      if (!p) return;
      if (Math.hypot(p.x - cx, p.z - cz) < Math.max(0.4, radius * 0.45)) {
        dragging = true;
        controls.enabled = false;
      }
    }
    function onMove(e) {
      if (!dragging) return;
      toNdc(e);
      const p = hitPlane();
      if (!p) return;
      cx = Math.max(-EXT, Math.min(EXT, +p.x.toFixed(3)));
      cz = Math.max(-EXT, Math.min(EXT, +p.z.toFixed(3)));
    }
    function onUp() {
      dragging = false;
      controls.enabled = true;
    }
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    // --- Bucle de animación ---
    let raf;
    const tmp = new THREE.Vector3();
    function frame() {
      raf = requestAnimationFrame(frame);
      if (playing) {
        t += speed;
        if (t > 1) t = 0;
      }
      const s = 2 * Math.PI * t;
      const px = cx + radius * Math.cos(s);
      const pz = cz + radius * Math.sin(s);
      const acc = phiTurns * sweptAngle(t); // fase = (Φ/2π)·θ barrido
      tmp.set(px, 0.04, pz);
      dot.position.copy(tmp);
      phaseArrow.position.set(px, 0.62, pz);
      phaseArrow.setDirection(new THREE.Vector3(Math.cos(acc), 0, Math.sin(acc)));
      stem.geometry.setFromPoints([new THREE.Vector3(px, 0.04, pz), new THREE.Vector3(px, 0.62, pz)]);
      handle.position.set(cx, 0.02, cz);
      cap.position.set(0, 2.6, 0);

      const nd = Math.round((acc * 180) / Math.PI);
      if (nd !== accPhaseDeg) accPhaseDeg = nd;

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
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  // Reconstruir el lazo al cambiar centro/radio (tras montaje de la escena)
  $effect(() => {
    cx; cz; radius;
    rebuildLoopFn?.();
  });
</script>

<div class="viz">
  <div class="stage">
    <div class="canvas" bind:this={container}></div>
    <!-- Reloj de fase (overlay SVG): la fibra U(1) -->
    <svg class="clock" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--line)" stroke-width="2" />
      <circle cx="32" cy="6" r="2" fill="var(--ink-faint)" />
      <g transform="rotate({accPhaseDeg} 32 32)">
        <line x1="32" y1="32" x2="32" y2="9" stroke="var(--vec)" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="32" cy="9" r="3" fill="var(--vec)" />
      </g>
      <circle cx="32" cy="32" r="2.5" fill="var(--ink-dim)" />
    </svg>
  </div>

  <div class="readout">
    <div class="metric">
      <span class="label">Flujo Φ</span>
      <span class="val">{phiTurns.toFixed(2)}·2π</span>
    </div>
    <div class="metric">
      <span class="label">¿Solenoide dentro?</span>
      <span class="val" style="color:{encloses ? 'var(--geo)' : 'var(--ink-faint)'}">
        {encloses ? 'Sí' : 'No'}
      </span>
    </div>
    <div class="metric hl">
      <span class="label">Holonomía ∮A</span>
      <span class="val">{holonomyDeg}°</span>
      <span class="sub">= {holonomyTurns.toFixed(2)}·2π &nbsp;·&nbsp; fase actual {accPhaseDeg}°</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Recorrer'}</button>
    <button onclick={() => (t = 0)}>↺ Reiniciar</button>
    <label>
      Flujo Φ (·2π)
      <input type="range" min="0" max="2" step="0.01" bind:value={phiTurns} />
    </label>
    <label>
      Radio del lazo
      <input type="range" min="0.4" max="2.6" step="0.01" bind:value={radius} />
    </label>
  </div>

  <p class="caption">
    El potencial gauge <strong>A</strong> es una <em>conexión</em> sobre el círculo de fase U(1); aquí
    A = (Φ/2π)·dθ, la 1-forma del vórtice. Su curvatura F = dA es el campo magnético, que vale
    <strong>B = 0</strong> fuera del solenoide (la región es plana). Y sin embargo la
    <span style="color:var(--vec)">flecha de fase</span> gira al recorrer el
    <span style="color:var(--geo)">lazo</span>: la <strong>holonomía ∮A = Φ</strong> si el lazo
    encierra el solenoide, y <strong>0</strong> si no — el efecto <strong>Aharonov–Bohm</strong>.
    Arrastra el centro del lazo dentro o fuera del origen para verlo. Es la misma matemática que el
    campo vórtice (De Rham, Acto V), la fase de Berry (Acto VI) y la holonomía (Acto IV): el
    electromagnetismo es transporte paralelo en un círculo de fase.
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
    top: 12px;
    right: 12px;
    width: 76px;
    height: 76px;
    background: rgba(20, 18, 34, 0.6);
    border: 1px solid var(--line);
    border-radius: 10px;
    pointer-events: none;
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
    font-size: 0.7rem;
    color: var(--ink-dim);
    margin-top: 0.15rem;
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
