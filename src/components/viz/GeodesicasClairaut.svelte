<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let psi0 = $state(0.45); // inclinación inicial respecto al meridiano (rad)
  let playing = $state(autoMotion());
  let idx = $state(0); // índice del punto actual en la geodésica

  let container;
  let setPsiFn; // asignada en onMount; reconstruye la geodésica al cambiar ψ0
  let nPts = $state(1); // nº de puntos de la geodésica actual
  const R = 1.6; // radio visual de la esfera

  // Lecturas vivas (se actualizan en el bucle)
  let clairLive = $state(0); // r·sinψ medido en el punto actual (debe ser ≈ const)
  let maxLatDeg = $state(0); // latitud máxima alcanzada

  // Stepper de superficie embebida (esfera unidad, normal = posición).
  // Integra una geodésica: avanza P += V·h, reproyecta a la esfera y
  // re-tangencializa V restando su componente normal y renormalizando.
  function buildGeodesic(psi) {
    const h = 0.012;
    const steps = Math.ceil((2 * Math.PI) / h) + 2; // una vuelta completa
    const P = new THREE.Vector3(1, 0, 0); // arranca en el ecuador
    const meridian = new THREE.Vector3(0, 1, 0); // hacia el polo norte
    const parallel = new THREE.Vector3(0, 0, 1); // hacia el este
    const V = meridian
      .clone()
      .multiplyScalar(Math.cos(psi))
      .add(parallel.clone().multiplyScalar(Math.sin(psi)));
    V.normalize();

    const pts = [];
    const clair = [];
    let maxLat = 0;
    for (let i = 0; i < steps; i++) {
      pts.push(P.clone());
      const r = Math.hypot(P.x, P.z); // distancia al eje = sinθ
      const east = r > 1e-6 ? new THREE.Vector3(-P.z, 0, P.x).multiplyScalar(1 / r) : new THREE.Vector3(0, 0, 1);
      const sinPsi = Math.abs(V.dot(east)); // proyección sobre el paralelo
      clair.push(r * sinPsi); // constante de Clairaut
      const lat = Math.asin(THREE.MathUtils.clamp(P.y, -1, 1));
      if (Math.abs(lat) > Math.abs(maxLat)) maxLat = lat;
      // un paso del integrador embebido
      P.addScaledVector(V, h);
      P.normalize(); // reproyecta a la esfera
      V.addScaledVector(P, -V.dot(P)); // resta la componente normal
      V.normalize(); // re-tangencializa
    }
    return { pts, clair, maxLat };
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.4, 2.4, 4.2);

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

    // --- Esfera de revolución (eje y) ---
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(R, 64, 48),
      new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.82,
        shininess: 30,
        specular: 0x444466,
      })
    );
    scene.add(sphere);

    // eje de revolución
    const axisMat = new THREE.LineBasicMaterial({ color: 0x6a6690, transparent: true, opacity: 0.7 });
    scene.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, -R * 1.25, 0),
          new THREE.Vector3(0, R * 1.25, 0),
        ]),
        axisMat
      )
    );

    // --- Retícula lat/long ---
    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.5 });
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

    // --- Geodésica (tubo dorado), se reconstruye al cambiar ψ0 ---
    const geoGroup = new THREE.Group();
    scene.add(geoGroup);
    const geoMat = new THREE.MeshBasicMaterial({ color: 0xd9b46a });

    // --- Paralelos límite (barrera de Clairaut, azules) ---
    const barrierGroup = new THREE.Group();
    scene.add(barrierGroup);
    const barrierMat = new THREE.LineBasicMaterial({ color: 0x5fb6d6, transparent: true, opacity: 0.95 });

    // --- Punto que avanza ---
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff7a59 })
    );
    scene.add(dot);

    let geo = null; // { pts, clair, maxLat }

    function setPsi(psi) {
      geo = buildGeodesic(psi);
      nPts = geo.pts.length;
      maxLatDeg = Math.round((geo.maxLat * 180) / Math.PI);
      // tubo de la geodésica
      while (geoGroup.children.length) {
        const c = geoGroup.children.pop();
        c.geometry?.dispose();
      }
      const curvePts = geo.pts.map((p) => p.clone().multiplyScalar(R));
      const curve = new THREE.CatmullRomCurve3(curvePts, false);
      geoGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 600, 0.024, 10, false), geoMat));
      // paralelos límite a y = ±cos(ψ0), radio = sin(ψ0)
      while (barrierGroup.children.length) {
        const c = barrierGroup.children.pop();
        c.geometry?.dispose();
      }
      const rB = Math.sin(psi) * R;
      const yB = Math.cos(psi) * R;
      for (const sgn of [1, -1]) {
        const pts = [];
        for (let i = 0; i <= 96; i++) {
          const a = (2 * Math.PI * i) / 96;
          pts.push(new THREE.Vector3(rB * Math.cos(a), sgn * yB, rB * Math.sin(a)));
        }
        barrierGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), barrierMat));
      }
      if (idx >= nPts) idx = 0;
    }

    setPsi(psi0);
    setPsiFn = setPsi;

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (geo) {
        if (playing) {
          idx = (idx + 2) % geo.pts.length;
        }
        const p = geo.pts[Math.min(idx, geo.pts.length - 1)];
        dot.position.copy(p).multiplyScalar(R);
        clairLive = geo.clair[Math.min(idx, geo.clair.length - 1)];
      }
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

  // Reconstruir la geodésica al cambiar ψ0 (tras el montaje de la escena)
  $effect(() => {
    psi0;
    setPsiFn?.(psi0);
  });

  let psi0Deg = $derived(Math.round((psi0 * 180) / Math.PI));
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Inclinación inicial ψ₀</span>
      <span class="val">{psi0Deg}°</span>
    </div>
    <div class="metric hl">
      <span class="label">Clairaut r·sin ψ</span>
      <span class="val">{clairLive.toFixed(3)}</span>
    </div>
    <div class="metric">
      <span class="label">Latitud máxima</span>
      <span class="val">{Math.abs(maxLatDeg)}°</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Reproducir'}</button>
    <button onclick={() => (idx = 0)}>↺ Reiniciar</button>
    <label>
      Recorrido
      <input type="range" min="0" max={Math.max(nPts - 1, 1)} step="1" bind:value={idx} oninput={() => (playing = false)} />
    </label>
    <label>
      Inclinación ψ₀
      <input type="range" min="0.05" max={Math.PI / 2 - 0.02} step="0.01" bind:value={psi0} />
    </label>
  </div>

  <p class="caption">
    Una <span style="color:var(--brass)">geodésica</span> integrada paso a paso sobre la esfera, lanzada
    desde el ecuador con inclinación ψ₀ respecto al meridiano. Sube, roza el
    <span style="color:var(--geo)">paralelo límite</span> y vuelve: no puede cruzarlo. El
    <strong>teorema de Clairaut</strong> dice por qué — a lo largo de toda geodésica de una superficie de
    revolución el producto <strong>r·sin ψ</strong> permanece constante (mira la lectura central: no se
    mueve). Cuanto más recta sale (ψ₀→0), más alto llega; lanzada casi paralela (ψ₀→90°) apenas se
    despega del ecuador. Es el análogo geométrico de la <strong>2ª ley de Kepler</strong>: en el plano,
    r·sin ψ constante es la conservación del momento angular (velocidad areolar constante). Arrastra para
    rotar la esfera.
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
