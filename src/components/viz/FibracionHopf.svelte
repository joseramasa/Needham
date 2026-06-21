<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let theta0 = $state(Math.PI / 2); // colatitud del anillo de puntos base en S²
  let playing = $state(autoMotion());
  let activeDeg = $state(0); // fase φ₀ de la fibra resaltada (lectura)

  let container;
  let rebuildFibersFn; // asignada en onMount; la usa el $effect de abajo

  // --- Parámetros del dibujo ---
  const N = 16; // nº de fibras del toro principal (variando φ₀)
  const N2 = 10; // nº de fibras del toro exterior fijo (toros anidados)
  const THETA2 = 2.05; // colatitud fija del toro exterior
  const SEGS = 128; // puntos por fibra
  const SCALE = 0.7; // factor de encuadre tras la proyección
  const BASE_O = new THREE.Vector3(3.3, 0.9, 0); // centro de la esfera de Bloch (inset)
  const BASE_R = 0.55; // radio de la esfera de Bloch

  // Referencias mutables compartidas entre onMount y el bucle
  let mainFibers = []; // [{ mesh, hue }]
  let baseDots = []; // puntos base en S² (alineados con mainFibers)
  let activeMarker = null; // punto base resaltado
  let fiberGroup = null;

  // Fibra de Hopf de un punto base (θ₀,φ₀): círculo en S³ proyectado a ℝ³.
  // q(ψ) = (cos(θ₀/2)·e^{iψ}, sin(θ₀/2)·e^{i(ψ+φ₀)})
  // (a,b,c,d) = (z1x,z1y,z2x,z2y); proyección estereográfica desde (0,0,0,1): (a,b,c)/(1−d).
  function fiberPoints(t0, phi0) {
    const c1 = Math.cos(t0 / 2);
    const s1 = Math.sin(t0 / 2); // < 1 mientras t0 < π ⇒ d = s1·sin(...) < 1 ⇒ sin polo
    const pts = [];
    for (let i = 0; i < SEGS; i++) {
      const psi = (2 * Math.PI * i) / SEGS;
      const a = c1 * Math.cos(psi);
      const b = c1 * Math.sin(psi);
      const c = s1 * Math.cos(psi + phi0);
      const d = s1 * Math.sin(psi + phi0);
      const k = 1 - d; // siempre > 0 con t0 < π
      pts.push(new THREE.Vector3((a / k) * SCALE, (b / k) * SCALE, (c / k) * SCALE));
    }
    return pts;
  }

  function fiberTube(t0, phi0, color, radius, opacity) {
    const curve = new THREE.CatmullRomCurve3(fiberPoints(t0, phi0), true, 'catmullrom', 0.5);
    const geo = new THREE.TubeGeometry(curve, SEGS, radius, 10, true);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      roughness: 0.45,
      metalness: 0.1,
      transparent: true,
      opacity,
    });
    return new THREE.Mesh(geo, mat);
  }

  // Punto en la esfera de Bloch (S²) en coordenadas del inset
  function blochPoint(t0, phi0) {
    return new THREE.Vector3(
      Math.sin(t0) * Math.cos(phi0),
      Math.cos(t0),
      Math.sin(t0) * Math.sin(phi0)
    )
      .multiplyScalar(BASE_R)
      .add(BASE_O);
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 200);
    camera.position.set(4.2, 3.0, 8.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.target.set(0.9, 0.2, 0);
    controls.minDistance = 4;
    controls.maxDistance = 22;

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dir.position.set(5, 6, 4);
    scene.add(dir);

    // --- Grupo de fibras proyectadas (se rota lento; se reconstruye al cambiar θ₀) ---
    fiberGroup = new THREE.Group();
    scene.add(fiberGroup);

    // --- Toro exterior fijo (dim) para mostrar toros anidados ---
    const outerGroup = new THREE.Group();
    fiberGroup.add(outerGroup);
    for (let j = 0; j < N2; j++) {
      const phi0 = (2 * Math.PI * j) / N2;
      outerGroup.add(fiberTube(THETA2, phi0, 0x5fb6d6, 0.012, 0.22));
    }

    // --- Esfera de Bloch (inset) ---
    const blochSphere = new THREE.Mesh(
      new THREE.SphereGeometry(BASE_R, 48, 32),
      new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.8,
        shininess: 30,
        specular: 0x444466,
      })
    );
    blochSphere.position.copy(BASE_O);
    scene.add(blochSphere);

    const blochGridMat = new THREE.LineBasicMaterial({
      color: 0x4a4668,
      transparent: true,
      opacity: 0.5,
    });
    const blochGrid = new THREE.Group();
    for (let k = 1; k < 4; k++) {
      const lat = (Math.PI * k) / 4 - Math.PI / 2;
      const r = BASE_R * Math.cos(lat);
      const y = BASE_R * Math.sin(lat);
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (2 * Math.PI * i) / 48;
        pts.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)).add(BASE_O));
      }
      blochGrid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), blochGridMat));
    }
    for (let k = 0; k < 6; k++) {
      const lon = (Math.PI * k) / 3;
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const a = (Math.PI * i) / 32 - Math.PI / 2;
        pts.push(
          new THREE.Vector3(
            BASE_R * Math.cos(a) * Math.cos(lon),
            BASE_R * Math.sin(a),
            BASE_R * Math.cos(a) * Math.sin(lon)
          ).add(BASE_O)
        );
      }
      blochGrid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), blochGridMat));
    }
    scene.add(blochGrid);

    // Marcador del punto base resaltado (sobre la esfera de Bloch)
    activeMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    scene.add(activeMarker);

    // --- Construcción/reconstrucción del toro principal (anillo de fibras) ---
    const mainGroup = new THREE.Group();
    fiberGroup.add(mainGroup);
    const baseDotGroup = new THREE.Group();
    scene.add(baseDotGroup);

    function clearGroup(g, alsoDisposeMat) {
      while (g.children.length) {
        const c = g.children.pop();
        c.geometry?.dispose();
        if (alsoDisposeMat) c.material?.dispose();
      }
    }

    function rebuildFibers(t0) {
      clearGroup(mainGroup, true);
      clearGroup(baseDotGroup, true);
      mainFibers = [];
      baseDots = [];
      for (let j = 0; j < N; j++) {
        const phi0 = (2 * Math.PI * j) / N;
        const hue = j / N; // degradado por φ₀
        const color = new THREE.Color().setHSL(hue, 0.62, 0.6);
        const mesh = fiberTube(t0, phi0, color, 0.02, 0.6);
        mainGroup.add(mesh);
        mainFibers.push({ mesh, color });

        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.035, 12, 12),
          new THREE.MeshBasicMaterial({ color })
        );
        dot.position.copy(blochPoint(t0, phi0));
        baseDotGroup.add(dot);
        baseDots.push({ dot, phi0 });
      }
    }

    rebuildFibers(theta0);
    rebuildFibersFn = rebuildFibers;

    // --- Bucle de animación ---
    let raf;
    let hphase = 0; // índice flotante de la fibra resaltada
    const speed = 0.012;
    let lastIdx = -1;

    function frame() {
      raf = requestAnimationFrame(frame);

      if (playing) {
        hphase += speed;
        if (hphase >= N) hphase -= N;
        fiberGroup.rotation.y += 0.0016; // rotación lenta de la escena
      }
      const idx = Math.floor(hphase) % N;

      // Resaltar la fibra activa y atenuar las demás
      for (let j = 0; j < mainFibers.length; j++) {
        const m = mainFibers[j].mesh.material;
        const on = j === idx;
        m.emissiveIntensity = on ? 1.5 : 0.4;
        m.opacity = on ? 0.95 : 0.5;
      }

      // Mover el marcador del punto base al de la fibra activa
      if (baseDots[idx]) {
        activeMarker.position.copy(blochPoint(theta0, baseDots[idx].phi0));
        activeMarker.material.color.copy(mainFibers[idx].color);
      }

      if (idx !== lastIdx && baseDots[idx]) {
        lastIdx = idx;
        activeDeg = Math.round((baseDots[idx].phi0 * 180) / Math.PI);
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
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material?.dispose();
      });
    };
  });

  // Reconstruir las fibras cuando cambie θ₀ (tras el montaje de la escena)
  $effect(() => {
    theta0;
    rebuildFibersFn?.(theta0);
  });

  // Lecturas
  let theta0Deg = $derived(Math.round((theta0 * 180) / Math.PI));
  let totalFibers = $derived(N + N2);
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Colatitud θ₀ del anillo</span>
      <span class="val">{theta0Deg}°</span>
    </div>
    <div class="metric">
      <span class="label">Fibras dibujadas</span>
      <span class="val">{totalFibers}</span>
    </div>
    <div class="metric hl">
      <span class="label">Fibra activa φ₀</span>
      <span class="val">{activeDeg}°</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Reproducir'}</button>
    <label>
      Colatitud θ₀
      <input type="range" min="0.4" max="1.8" step="0.01" bind:value={theta0} />
    </label>
  </div>

  <p class="caption">
    La <strong>fibración de Hopf</strong> S³→S² es el espacio de estados del cúbit: la base S² es la
    <span style="color:var(--geo)">esfera de Bloch</span> (inset, a la derecha) y la fibra de cada
    punto base es la <strong>fase global</strong>, un círculo en S³. Proyectadas a ℝ³ por
    estereográfica, esas fibras son <span style="color:var(--vec)">círculos de Villarceau</span>
    enlazados sobre <span style="color:var(--geo)">toros anidados</span>; cada par de fibras está
    enlazado exactamente una vez. El slider mueve la colatitud θ₀ del anillo de puntos base (cambia
    el tamaño del toro); la fibra resaltada recorre el anillo. Arrastra para rotar.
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
    height: 460px;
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
    width: 160px;
    accent-color: var(--brass);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.4rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
