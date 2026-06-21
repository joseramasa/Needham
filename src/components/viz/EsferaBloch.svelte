<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

  // --- Estado reactivo (Svelte 5 runes) ---
  // |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩
  let theta = $state(Math.PI / 3); // 0..π  (0 = |0⟩ polo norte, π = |1⟩ polo sur)
  let phi = $state(Math.PI / 4); // 0..2π (longitud)

  let container;

  const R = 1.4; // radio de la esfera

  // Vector de Bloch a partir de (θ, φ). Eje vertical = +y.
  function blochFromAngles(th, ph) {
    return new THREE.Vector3(
      Math.sin(th) * Math.cos(ph), // +x = |+⟩
      Math.cos(th), //                +y = |0⟩
      Math.sin(th) * Math.sin(ph) //  +z = |i⟩
    );
  }

  // Recupera (θ, φ) desde un vector de Bloch unitario.
  function anglesFromBloch(b) {
    const th = Math.acos(THREE.MathUtils.clamp(b.y, -1, 1));
    let ph = Math.atan2(b.z, b.x);
    if (ph < 0) ph += 2 * Math.PI;
    return { th, ph };
  }

  // Etiqueta de texto como sprite (CanvasTexture) para rotular los estados base.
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

  // Botones de puerta: la puerta rota el vector de Bloch un ángulo π sobre un eje.
  let applyGateFn; // asignada en onMount
  function gate(axisVec) {
    applyGateFn?.(axisVec);
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.0, 2.0, 3.8);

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

    // Recursos a liberar al desmontar.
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
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(sphere);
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

    // --- Estados base: punto de color + etiqueta sprite ---
    // colores: geo (azul) para el eje |0⟩/|1⟩ vertical, vec (naranja) para los ecuatoriales.
    const C0 = '#5fb6d6'; // azul (--geo)
    const CEQ = '#ffd2c4'; // naranja claro (--vec-ghost)
    const bases = [
      { v: new THREE.Vector3(0, 1, 0), t: '|0⟩', c: C0 },
      { v: new THREE.Vector3(0, -1, 0), t: '|1⟩', c: C0 },
      { v: new THREE.Vector3(1, 0, 0), t: '|+⟩', c: CEQ },
      { v: new THREE.Vector3(-1, 0, 0), t: '|−⟩', c: CEQ },
      { v: new THREE.Vector3(0, 0, 1), t: '|i⟩', c: CEQ },
      { v: new THREE.Vector3(0, 0, -1), t: '|−i⟩', c: CEQ },
    ];
    const dotGeo = new THREE.SphereGeometry(0.045, 12, 12);
    disposables.push(dotGeo);
    for (const b of bases) {
      const m = new THREE.MeshBasicMaterial({ color: b.c });
      const pt = new THREE.Mesh(dotGeo, m);
      pt.position.copy(b.v.clone().multiplyScalar(R));
      scene.add(pt);
      disposables.push(m);
      const lbl = makeLabel(b.t, b.c);
      lbl.sp.position.copy(b.v.clone().multiplyScalar(R * 1.22));
      scene.add(lbl.sp);
      disposables.push(lbl.tex, lbl.mat);
    }

    // --- Ejes guía (tenues) ---
    const axisMat = new THREE.LineBasicMaterial({ color: 0x6a6488, transparent: true, opacity: 0.45 });
    disposables.push(axisMat);
    const axisGroup = new THREE.Group();
    for (const a of [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]) {
      const g = new THREE.BufferGeometry().setFromPoints([
        a.clone().multiplyScalar(-R * 1.1),
        a.clone().multiplyScalar(R * 1.1),
      ]);
      axisGroup.add(new THREE.Line(g, axisMat));
      disposables.push(g);
    }
    scene.add(axisGroup);

    // --- Vector de Bloch (flecha del centro a b) y puntito en la superficie ---
    const arrow = new THREE.ArrowHelper(
      blochFromAngles(theta, phi),
      new THREE.Vector3(0, 0, 0),
      R,
      0xff7a59, // --vec
      0.22,
      0.13
    );
    scene.add(arrow);

    const tipGeo = new THREE.SphereGeometry(0.07, 16, 16);
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xff7a59 });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    scene.add(tip);
    disposables.push(tipGeo, tipMat);

    // --- Animación de puerta (rotación de ~0.4 s) ---
    let gateAnim = null; // { axis, from, t0 }
    const GATE_MS = 400;

    applyGateFn = (axisVec) => {
      if (gateAnim) return; // ignora si ya hay una en curso
      gateAnim = {
        axis: axisVec.clone().normalize(),
        from: blochFromAngles(theta, phi),
        t0: performance.now(),
      };
    };

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);

      let b;
      if (gateAnim) {
        const el = performance.now() - gateAnim.t0;
        const k = Math.min(el / GATE_MS, 1);
        const ang = k * Math.PI;
        b = gateAnim.from.clone().applyAxisAngle(gateAnim.axis, ang);
        const a = anglesFromBloch(b);
        theta = a.th; // mantiene readouts y sliders sincronizados
        phi = a.ph;
        if (el >= GATE_MS) gateAnim = null;
      } else {
        b = blochFromAngles(theta, phi);
      }

      arrow.setDirection(b.clone().normalize());
      tip.position.copy(b.clone().multiplyScalar(R));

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
      applyGateFn = null;
      controls.dispose();
      for (const d of disposables) d.dispose?.();
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  // --- Lecturas (derivadas) ---
  const X_AXIS = new THREE.Vector3(1, 0, 0);
  const Y_AXIS = new THREE.Vector3(0, 1, 0);
  const Z_AXIS = new THREE.Vector3(0, 0, 1);
  const H_AXIS = new THREE.Vector3(1, 1, 0); // (x+y)/√2 normalizado al aplicar

  let thetaDeg = $derived(Math.round((theta * 180) / Math.PI));
  let phiDeg = $derived(((Math.round((phi * 180) / Math.PI) % 360) + 360) % 360);
  let a0 = $derived(Math.cos(theta / 2)); // amplitud de |0⟩ (real ≥ 0)
  let a1mod = $derived(Math.sin(theta / 2)); // módulo de la amplitud de |1⟩
  let xiVal = $derived(Math.tan(theta / 2)); // estereográfica |ξ|
  let xiStr = $derived(xiVal > 1000 || !isFinite(xiVal) ? '∞' : xiVal.toFixed(3));
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Amplitud de |0⟩ = cos(θ/2)</span>
      <span class="val">{a0.toFixed(3)}</span>
    </div>
    <div class="metric">
      <span class="label">Amplitud de |1⟩ = e^{'{iφ}'} sin(θ/2)</span>
      <span class="val">{a1mod.toFixed(3)} ∠{phiDeg}°</span>
    </div>
    <div class="metric">
      <span class="label">ξ = tan(θ/2) · e^{'{iφ}'} (estereográfica)</span>
      <span class="val">{xiStr} ∠{phiDeg}°</span>
    </div>
    <div class="metric hl">
      <span class="label">Estado (θ, φ)</span>
      <span class="val">{thetaDeg}°, {phiDeg}°</span>
    </div>
  </div>

  <div class="controls">
    <span class="gates-label">Puertas:</span>
    <button onclick={() => gate(X_AXIS)} title="Rotación π sobre el eje x">X</button>
    <button onclick={() => gate(Y_AXIS)} title="Rotación π sobre el eje z">Y</button>
    <button onclick={() => gate(Z_AXIS)} title="Rotación π sobre el eje vertical y">Z</button>
    <button onclick={() => gate(H_AXIS)} title="Hadamard: rotación π sobre (x+y)/√2">H</button>
    <button onclick={() => { theta = 0; phi = 0; }} title="Volver a |0⟩">↺ |0⟩</button>
    <label>
      θ (colatitud)
      <input type="range" min="0" max={Math.PI} step="0.01" bind:value={theta} />
    </label>
    <label>
      φ (longitud)
      <input type="range" min="0" max={2 * Math.PI} step="0.01" bind:value={phi} />
    </label>
  </div>

  <p class="caption">
    Un cúbit es un punto de la <strong>esfera de Bloch</strong>, que es la
    <span style="color:var(--geo)">esfera de Riemann</span> del Acto II: la proyección estereográfica
    ξ = e^{'{iφ}'} tan(θ/2) lleva el polo norte
    <span style="color:var(--geo)">|0⟩</span> al origen y el polo sur
    <span style="color:var(--geo)">|1⟩</span> al infinito. El ecuador reúne las superposiciones
    iguales <span style="color:var(--vec-ghost)">|+⟩, |−⟩, |i⟩, |−i⟩</span>. La flecha
    <span style="color:var(--vec)">naranja</span> es el vector de Bloch b = (sinθ·cosφ, cosθ, sinθ·sinφ).
    Las <strong>puertas</strong> X, Y, Z y H son rotaciones de π de la esfera; la
    <em>fase global</em> no mueve el punto, por eso no se ve. Arrastra para rotar.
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
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--ink-faint);
  }
  .metric .val {
    font-size: 1.35rem;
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
