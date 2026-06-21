<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // θ = colatitud del paralelo (ángulo desde el polo norte)
  let thetaDeg = $state(50);
  let u = $state(0); // 0 = cono envuelto sobre la esfera · 1 = sector plano
  let unrolling = $state(autoMotion());

  let container;
  let updateFn; // asignada en onMount; la usa el $effect

  const NS = 10; // segmentos a lo largo de la generatriz
  const NA = 140; // segmentos alrededor

  // Geometría del cono tangente al paralelo de colatitud θ (esfera unidad, eje +y).
  // Apex en (0, secθ, 0); paralelo en y = cosθ, radio sinθ; generatriz L = tanθ.
  function geom(theta) {
    const st = Math.sin(theta),
      ct = Math.cos(theta);
    const apex = new THREE.Vector3(0, 1 / ct, 0);
    const C0 = new THREE.Vector3(st, ct, 0); // contacto en α=0
    const L = Math.tan(theta);
    const es = C0.clone().sub(apex).normalize(); // arista de corte (se mantiene fija)
    const t0 = new THREE.Vector3(0, 0, 1); // tangente al paralelo en α=0
    return { st, ct, apex, C0, L, es, t0 };
  }

  function wrapped(g, s, alpha) {
    const c = new THREE.Vector3(g.st * Math.cos(alpha), g.ct, g.st * Math.sin(alpha));
    return g.apex.clone().lerp(c, s); // s: apex(0) → paralelo(1)
  }
  function flat(g, s, alpha) {
    const psi = alpha * g.ct; // ψ = α·cosθ  (longitud de arco conservada)
    const r = s * g.L;
    return g.apex
      .clone()
      .addScaledVector(g.es, r * Math.cos(psi))
      .addScaledVector(g.t0, r * Math.sin(psi));
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(4.2, 2.6, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3.5;
    controls.maxDistance = 14;
    controls.target.set(0, 0.6, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dir.position.set(5, 6, 4);
    scene.add(dir);

    // --- Esfera ---
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 48),
      new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.55,
        shininess: 30,
        specular: 0x444466,
      })
    );
    scene.add(sphere);

    // retícula de meridianos/paralelos tenue
    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.35 });
    const grid = new THREE.Group();
    for (let k = 0; k < 12; k++) {
      const lon = (Math.PI * k) / 6;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (Math.PI * i) / 48 - Math.PI / 2;
        pts.push(new THREE.Vector3(Math.cos(a) * Math.cos(lon), Math.sin(a), Math.cos(a) * Math.sin(lon)));
      }
      grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
    }
    scene.add(grid);

    // --- Casquete esférico encerrado (área = holonomía) ---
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
      const g = new THREE.SphereGeometry(1.004, 64, 32, 0, Math.PI * 2, 0, theta);
      cap = new THREE.Mesh(g, capMat);
      scene.add(cap);
    }

    // --- Cono desplegable (malla parametrizada s×α) ---
    const coneGeo = new THREE.BufferGeometry();
    const nv = (NS + 1) * (NA + 1);
    const pos = new Float32Array(nv * 3);
    coneGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const idx = [];
    for (let i = 0; i < NS; i++) {
      for (let j = 0; j < NA; j++) {
        const a = i * (NA + 1) + j;
        const b = a + 1;
        const c = a + (NA + 1);
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    coneGeo.setIndex(idx);
    const coneMat = new THREE.MeshPhongMaterial({
      color: 0xd9b46a,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      shininess: 60,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    scene.add(cone);

    // línea del paralelo / camino (borde s=1 de la malla)
    const pathGeo = new THREE.BufferGeometry();
    const pathPos = new Float32Array((NA + 1) * 3);
    pathGeo.setAttribute('position', new THREE.BufferAttribute(pathPos, 3));
    const path = new THREE.Line(pathGeo, new THREE.LineBasicMaterial({ color: 0x5fb6d6, linewidth: 2 }));
    scene.add(path);

    // aristas de corte (α=0 y α=2π) para ver el déficit al desplegar
    const edgeMat0 = new THREE.LineBasicMaterial({ color: 0xece7df });
    const edgeMat1 = new THREE.LineBasicMaterial({ color: 0xff7a59 });
    const edge0 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), edgeMat0);
    const edge1 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), edgeMat1);
    scene.add(edge0, edge1);

    // --- Campo del vector transportado (constante sobre el papel desenrollado) ---
    const K = 13;
    const arrows = [];
    for (let k = 0; k < K; k++) {
      const ar = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 0.17, 0xff7a59, 0.08, 0.055);
      scene.add(ar);
      arrows.push(ar);
    }
    // Fantasma del vector final, en el punto de partida: su ángulo con el
    // vector inicial es la holonomía (visible cuando el cono está enrollado).
    const ghost = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 0.17, 0xffd2c4, 0.08, 0.055);
    ghost.line.material.transparent = true;
    ghost.cone.material.transparent = true;
    scene.add(ghost);

    function update(thetaDeg, u) {
      const theta = (thetaDeg * Math.PI) / 180;
      const g = geom(theta);
      const p = coneGeo.attributes.position.array;
      for (let i = 0; i <= NS; i++) {
        const s = i / NS;
        for (let j = 0; j <= NA; j++) {
          const alpha = (2 * Math.PI * j) / NA;
          const W = wrapped(g, s, alpha);
          const F = flat(g, s, alpha);
          const k = (i * (NA + 1) + j) * 3;
          p[k] = W.x + (F.x - W.x) * u;
          p[k + 1] = W.y + (F.y - W.y) * u;
          p[k + 2] = W.z + (F.z - W.z) * u;
        }
      }
      coneGeo.attributes.position.needsUpdate = true;
      coneGeo.computeVertexNormals();

      // borde s=1 (paralelo / camino)
      const pp = pathGeo.attributes.position.array;
      const base = NS * (NA + 1) * 3;
      for (let j = 0; j <= NA; j++) {
        pp[j * 3] = p[base + j * 3];
        pp[j * 3 + 1] = p[base + j * 3 + 1];
        pp[j * 3 + 2] = p[base + j * 3 + 2];
      }
      pathGeo.attributes.position.needsUpdate = true;

      // aristas de corte (apex → borde, en α=0 y α=2π)
      const apexI = 0,
        endI = NA;
      const apex = new THREE.Vector3(p[0], p[1], p[2]);
      const e0 = new THREE.Vector3(p[base + apexI * 3], p[base + apexI * 3 + 1], p[base + apexI * 3 + 2]);
      const e1 = new THREE.Vector3(p[base + endI * 3], p[base + endI * 3 + 1], p[base + endI * 3 + 2]);
      edge0.geometry.setFromPoints([apex, e0]);
      edge1.geometry.setFromPoints([apex, e1]);

      // --- Vector transportado: V = t0 (constante en el desarrollo plano) ---
      // En el cono envuelto se reexpresa en el marco {ê_r, ê_t} de la superficie;
      // el desarrollo es una isometría que preserva esas componentes.
      const transp = (alpha) => {
        const psi = alpha * g.ct;
        const p = Math.sin(psi),
          q = Math.cos(psi);
        const c = new THREE.Vector3(g.st * Math.cos(alpha), g.ct, g.st * Math.sin(alpha));
        const erW = c.sub(g.apex).divideScalar(g.L); // ê_r envuelto (unitario)
        const etW = new THREE.Vector3(-Math.sin(alpha), 0, Math.cos(alpha)); // ê_t envuelto
        const dW = erW.multiplyScalar(p).add(etW.multiplyScalar(q));
        const dF = g.t0.clone(); // en el plano el vector es constante = t0
        return dW.lerp(dF, u).normalize();
      };
      const baseAt = (alpha) => wrapped(g, 1, alpha).lerp(flat(g, 1, alpha), u);

      for (let k = 0; k < K; k++) {
        const alpha = (2 * Math.PI * k) / K;
        arrows[k].position.copy(baseAt(alpha));
        arrows[k].setDirection(transp(alpha));
      }
      // fantasma del vector final, anclado en el punto de partida
      ghost.position.copy(baseAt(0));
      ghost.setDirection(transp(2 * Math.PI - 1e-6));
      const gop = Math.max(0, 1 - u) * 0.9;
      ghost.line.material.opacity = gop;
      ghost.cone.material.opacity = gop;
      ghost.visible = gop > 0.02;
    }

    rebuildCap((thetaDeg * Math.PI) / 180);
    update(thetaDeg, u);
    updateFn = (td, uu, capChanged) => {
      if (capChanged) rebuildCap((td * Math.PI) / 180);
      update(td, uu);
    };

    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (unrolling) {
        u += 0.006;
        if (u > 1) u = 1;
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

  // recalcular al cambiar θ (recrea el casquete) o u
  let prevTheta = thetaDeg;
  $effect(() => {
    const capChanged = thetaDeg !== prevTheta;
    prevTheta = thetaDeg;
    updateFn?.(thetaDeg, u, capChanged);
  });

  const theta = $derived((thetaDeg * Math.PI) / 180);
  const holon = $derived(2 * Math.PI * (1 - Math.cos(theta)));
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Colatitud θ</span>
      <span class="val">{thetaDeg}°</span>
    </div>
    <div class="metric">
      <span class="label">Ángulo del sector</span>
      <span class="val">{((2 * Math.PI * Math.cos(theta) * 180) / Math.PI).toFixed(0)}°</span>
    </div>
    <div class="metric hl">
      <span class="label">Holonomía = área del casquete</span>
      <span class="val">{holon.toFixed(2)}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (unrolling = !unrolling)}>{unrolling ? '⏸ Pausa' : '▶ Desenrollar'}</button>
    <button onclick={() => ((u = 0), (unrolling = true))}>↺ Reenrollar</button>
    <label>
      Desplegado
      <input type="range" min="0" max="1" step="0.001" bind:value={u} oninput={() => (unrolling = false)} />
    </label>
    <label>
      Colatitud θ
      <input type="range" min="20" max="70" step="1" bind:value={thetaDeg} />
    </label>
  </div>

  <p class="caption">
    El <span style="color:var(--brass)">cono dorado</span> es tangente a la esfera a lo largo del
    <span style="color:var(--geo)">paralelo azul</span>. Las <span style="color:var(--vec)"
      >flechas naranjas</span
    > son el vector transportado: al desenrollar el cono quedan <strong>todas paralelas</strong> (eso
    <em>es</em> el transporte paralelo). Pero el papel no cierra los 360°, y al reenrollarlo el vector
    final no coincide con el inicial (<span style="color:var(--vec-ghost)">fantasma</span>): el
    desfase es la <strong>holonomía</strong>, igual al hueco del sector y al área del
    <span style="color:var(--curtain-bright)">casquete</span> encerrado.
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
