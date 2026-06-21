<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let mode = $state('larmor'); // 'larmor' | 'rabi'
  let playing = $state(autoMotion());
  let speed = $state(1.0); // frecuencia angular (γ=1 ⇒ ω = |B|)
  let incl = $state(0.0); // inclinación de B respecto al eje +y (sólo Larmor)

  // Lecturas que el bucle escribe cada cuadro
  let prob = $state(0); // P(|1⟩) = (1 − S_y)/2
  let coneDeg = $state(70); // ángulo del cono (Larmor)

  let container;
  let resetFn; // asignada en onMount; la usa el $effect de abajo

  const R = 1.4; // radio de la esfera
  const BASE_DT = 0.05; // paso de integración por cuadro

  // Espín inicial en Larmor: 70° desviado del eje +y (cono nítido).
  const S0_LARMOR = new THREE.Vector3(Math.sin(1.2217), Math.cos(1.2217), 0).normalize();

  // Dirección del campo según el modo (unitaria).
  function fieldDir(m, tilt) {
    return m === 'rabi'
      ? new THREE.Vector3(1, 0, 0) // marco rotatorio en resonancia: B_ef sobre +x
      : new THREE.Vector3(Math.sin(tilt), Math.cos(tilt), 0); // B inclinable
  }

  // Etiqueta de texto como sprite (CanvasTexture) para rotular los polos.
  function makeLabel(text, color) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.font = 'bold 44px serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(0.55, 0.275, 1);
    return { sp, tex, mat };
  }

  // Integrador RK4 de dS/dt = ω × S (precesión rígida), renormalizando.
  function step(S, omega, h) {
    const f = (v) => omega.clone().cross(v);
    const k1 = f(S);
    const k2 = f(S.clone().addScaledVector(k1, h / 2));
    const k3 = f(S.clone().addScaledVector(k2, h / 2));
    const k4 = f(S.clone().addScaledVector(k3, h));
    S.addScaledVector(k1, h / 6)
      .addScaledVector(k2, h / 3)
      .addScaledVector(k3, h / 3)
      .addScaledVector(k4, h / 6)
      .normalize();
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.2, 2.1, 4.0);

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
    const dirLight = new THREE.DirectionalLight(0xfff0d8, 1.1);
    dirLight.position.set(5, 6, 4);
    scene.add(dirLight);

    const disposables = [];

    // --- Esfera ---
    const sphereGeo = new THREE.SphereGeometry(R, 64, 48);
    const sphereMat = new THREE.MeshPhongMaterial({
      color: 0x2a2740,
      transparent: true,
      opacity: 0.78,
      shininess: 30,
      specular: 0x444466,
    });
    scene.add(new THREE.Mesh(sphereGeo, sphereMat));
    disposables.push(sphereGeo, sphereMat);

    // --- Retícula lat/long ---
    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.5 });
    disposables.push(gridMat);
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
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      grid.add(new THREE.Line(g, gridMat));
      disposables.push(g);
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
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      grid.add(new THREE.Line(g, gridMat));
      disposables.push(g);
    }
    scene.add(grid);

    // --- Ejes guía tenues ---
    const axisMat = new THREE.LineBasicMaterial({ color: 0x6a6488, transparent: true, opacity: 0.45 });
    disposables.push(axisMat);
    for (const a of [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]) {
      const g = new THREE.BufferGeometry().setFromPoints([
        a.clone().multiplyScalar(-R * 1.1),
        a.clone().multiplyScalar(R * 1.1),
      ]);
      scene.add(new THREE.Line(g, axisMat));
      disposables.push(g);
    }

    // --- Etiquetas de los polos |0⟩ (+y) y |1⟩ (−y) ---
    const C0 = '#5fb6d6'; // --geo
    for (const b of [
      { v: new THREE.Vector3(0, 1, 0), t: '|0⟩' },
      { v: new THREE.Vector3(0, -1, 0), t: '|1⟩' },
    ]) {
      const lbl = makeLabel(b.t, C0);
      lbl.sp.position.copy(b.v.clone().multiplyScalar(R * 1.22));
      scene.add(lbl.sp);
      disposables.push(lbl.tex, lbl.mat);
    }

    // --- Flechas de campo B (--geo) y espín S (--vec) ---
    const origin = new THREE.Vector3(0, 0, 0);
    const arrowB = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), origin, R, 0x5fb6d6, 0.22, 0.13);
    scene.add(arrowB);
    const arrowS = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), origin, R, 0xff7a59, 0.22, 0.13);
    scene.add(arrowS);

    const tipGeo = new THREE.SphereGeometry(0.07, 16, 16);
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xff7a59 });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    scene.add(tip);
    disposables.push(tipGeo, tipMat);

    // --- Estela (traza) de la punta de S ---
    const TRAIL_MAX = 600;
    const trailPos = new Float32Array(TRAIL_MAX * 3);
    let trailCount = 0;
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({ color: 0xff7a59, transparent: true, opacity: 0.55 });
    scene.add(new THREE.Line(trailGeo, trailMat));
    disposables.push(trailGeo, trailMat);

    function pushTrail(v) {
      if (trailCount >= TRAIL_MAX) {
        trailPos.copyWithin(0, 3); // descarta el punto más viejo
        trailCount = TRAIL_MAX - 1;
      }
      trailPos[trailCount * 3] = v.x * R;
      trailPos[trailCount * 3 + 1] = v.y * R;
      trailPos[trailCount * 3 + 2] = v.z * R;
      trailCount++;
      trailGeo.attributes.position.needsUpdate = true;
      trailGeo.setDrawRange(0, trailCount);
    }

    // --- Estado del espín y reinicio ---
    const S = new THREE.Vector3();
    function reset() {
      if (mode === 'rabi') S.set(0, 1, 0); // polo norte |0⟩
      else S.copy(S0_LARMOR);
      trailCount = 0;
      trailGeo.setDrawRange(0, 0);
    }
    reset();
    resetFn = reset;

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);

      const dir = fieldDir(mode, incl).normalize();
      const omega = dir.clone().multiplyScalar(speed);

      if (playing) {
        step(S, omega, BASE_DT);
        pushTrail(S);
      }

      const sN = S.clone().normalize();
      arrowS.setDirection(sN);
      tip.position.copy(sN.clone().multiplyScalar(R));
      arrowB.setDirection(dir);

      // Lecturas
      prob = (1 - sN.y) / 2;
      coneDeg = Math.round((Math.acos(THREE.MathUtils.clamp(sN.dot(dir), -1, 1)) * 180) / Math.PI);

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
      resetFn = null;
      controls.dispose();
      for (const d of disposables) d.dispose?.();
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  // Reiniciar el espín y la estela al cambiar de modo (tras el montaje).
  $effect(() => {
    mode;
    resetFn?.();
  });
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Modo</span>
      <span class="val">{mode === 'rabi' ? 'Rabi' : 'Larmor'}</span>
    </div>
    <div class="metric">
      <span class="label">{mode === 'rabi' ? 'Frecuencia de Rabi Ω' : 'Frecuencia ω = γ|B|'}</span>
      <span class="val">{speed.toFixed(2)}</span>
    </div>
    {#if mode === 'rabi'}
      <div class="metric hl">
        <span class="label">P(|1⟩) = (1 − S_y)/2</span>
        <span class="val">{(prob * 100).toFixed(0)}%</span>
        <div class="meter"><div class="meter-fill" style="width:{prob * 100}%"></div></div>
      </div>
    {:else}
      <div class="metric hl">
        <span class="label">Ángulo del cono ∠(S, B)</span>
        <span class="val">{coneDeg}°</span>
      </div>
    {/if}
  </div>

  <div class="controls">
    <span class="gates-label">Modo:</span>
    <button class:active={mode === 'larmor'} onclick={() => (mode = 'larmor')}>Precesión (Larmor)</button>
    <button class:active={mode === 'rabi'} onclick={() => (mode = 'rabi')}>Resonancia (Rabi)</button>
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Reproducir'}</button>
    <button onclick={() => resetFn?.()}>↺ Reiniciar</button>
    <label>
      Velocidad (ω)
      <input type="range" min="0.2" max="3" step="0.05" bind:value={speed} />
    </label>
    {#if mode === 'larmor'}
      <label>
        Inclinación de B
        <input type="range" min="0" max="1.2" step="0.01" bind:value={incl} />
      </label>
    {/if}
  </div>

  <p class="caption">
    El espín <span style="color:var(--vec)">S</span> precesa en torno al campo
    <span style="color:var(--geo)">B</span> como un giroscopio: dS/dt = γ B × S. En modo
    <strong>Larmor</strong> el campo está fijo y la punta de S traza un <strong>cono</strong> a
    frecuencia ω = γ|B|, constante (Larmor). En <strong>resonancia</strong>, en el marco rotatorio el
    campo efectivo queda quieto sobre el ecuador (+x) y las <strong>oscilaciones de Rabi</strong>
    voltean el espín <span style="color:var(--geo)">|0⟩</span> ↔ <span style="color:var(--geo)">|1⟩</span>:
    la probabilidad P(|1⟩) late entre 0 y 1. Es el latido de toda puerta cuántica y de la RMN.
    Arrastra para rotar la esfera.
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
  .meter {
    margin-top: 0.35rem;
    height: 6px;
    border-radius: 3px;
    background: var(--curtain);
    overflow: hidden;
  }
  .meter-fill {
    height: 100%;
    background: var(--vec);
    transition: width 0.05s linear;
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
  .gates-label {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-faint);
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
    font-weight: 700;
  }
  .controls button:hover {
    background: var(--curtain-bright);
  }
  .controls button.active {
    background: var(--brass);
    color: var(--bg-soft);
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
