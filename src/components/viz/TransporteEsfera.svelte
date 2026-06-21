<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let phi = $state(Math.PI / 2); // ángulo de longitud del triángulo (= holonomía)
  let playing = $state(autoMotion());
  let t = $state(0); // progreso del recorrido [0,1]
  let speed = 0.0016;

  let container;
  let rebuildTriangleFn; // asignada en onMount; la usa el $effect de abajo
  const R = 1.6; // radio visual de la esfera

  // vértices del triángulo geodésico (polo + dos puntos del ecuador)
  const A = new THREE.Vector3(0, 1, 0); // polo norte
  const v0 = new THREE.Vector3(0, 0, 1); // vector inicial en B, a lo largo del ecuador

  function vertexB() {
    return new THREE.Vector3(1, 0, 0);
  }
  function vertexC(p) {
    return new THREE.Vector3(Math.cos(p), 0, Math.sin(p));
  }

  // Construye las 3 aristas (círculos máximos) del lazo B → C → A → B
  function buildEdges(p) {
    const B = vertexB();
    const C = vertexC(p);
    const mk = (s, e) => {
      const axis = new THREE.Vector3().crossVectors(s, e).normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(s.dot(e), -1, 1));
      return { start: s.clone(), end: e.clone(), axis, angle };
    };
    return [mk(B, C), mk(C, A), mk(A, B)];
  }

  // Estado del transporte paralelo en el parámetro s (longitud de arco recorrida).
  // Transporte a lo largo de un círculo máximo = rotación sobre su eje por el arco.
  function transportState(p, s) {
    const edges = buildEdges(p);
    const pos = vertexB();
    const vec = v0.clone();
    let rem = s;
    for (const e of edges) {
      const local = Math.min(Math.max(rem, 0), e.angle);
      if (local <= 0) break;
      pos.copy(e.start).applyAxisAngle(e.axis, local);
      vec.applyAxisAngle(e.axis, local);
      rem -= e.angle;
      if (rem < 0) break;
    }
    return { pos, vec, total: edges.reduce((a, e) => a + e.angle, 0) };
  }

  // Puntos de una arista para dibujarla como tubo
  function arcCurve(e, segs = 64) {
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (e.angle * i) / segs;
      pts.push(e.start.clone().applyAxisAngle(e.axis, a).multiplyScalar(R));
    }
    return new THREE.CatmullRomCurve3(pts);
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.4, 2.2, 4.2);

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

    // --- Esfera ---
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

    // --- Triángulo geodésico (se reconstruye al cambiar phi) ---
    const triGroup = new THREE.Group();
    scene.add(triGroup);
    const triMat = new THREE.MeshBasicMaterial({ color: 0x5fb6d6 });
    function rebuildTriangle(p) {
      while (triGroup.children.length) {
        const c = triGroup.children.pop();
        c.geometry?.dispose();
      }
      for (const e of buildEdges(p)) {
        const tube = new THREE.Mesh(new THREE.TubeGeometry(arcCurve(e), 64, 0.022, 8, false), triMat);
        triGroup.add(tube);
      }
    }

    // --- Vector fantasma (inicial en B) y vector transportado ---
    const ARROW = 0.62;
    const Bpos = vertexB().multiplyScalar(R);
    const ghost = new THREE.ArrowHelper(v0.clone(), Bpos, ARROW, 0xffd2c4, 0.18, 0.1);
    ghost.line.material.transparent = true;
    ghost.line.material.opacity = 0.5;
    ghost.cone.material.transparent = true;
    ghost.cone.material.opacity = 0.5;
    scene.add(ghost);

    const arrow = new THREE.ArrowHelper(v0.clone(), Bpos, ARROW, 0xff7a59, 0.2, 0.12);
    scene.add(arrow);

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff7a59 })
    );
    scene.add(dot);

    rebuildTriangle(phi);
    rebuildTriangleFn = rebuildTriangle;

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (playing) {
        const { total } = transportState(phi, 0);
        t += speed / total; // velocidad ~constante en arco
        if (t > 1) t = 0;
      }
      const { pos, vec, total } = transportState(phi, t * (buildEdges(phi).reduce((a, e) => a + e.angle, 0)));
      const o = pos.clone().multiplyScalar(R);
      arrow.position.copy(o);
      arrow.setDirection(vec.clone().normalize());
      dot.position.copy(o);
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

  // Reconstruir el triángulo cuando cambie φ (tras el montaje de la escena)
  $effect(() => {
    phi;
    rebuildTriangleFn?.(phi);
  });

  // Lecturas (exactas para este triángulo: holonomía = área = phi)
  let deg = $derived(Math.round((phi * 180) / Math.PI));
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Longitud φ</span>
      <span class="val">{deg}°</span>
    </div>
    <div class="metric">
      <span class="label">Área encerrada</span>
      <span class="val">{(phi).toFixed(2)} sr</span>
    </div>
    <div class="metric hl">
      <span class="label">Holonomía (giro del vector)</span>
      <span class="val">{deg}°</span>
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
      Tamaño φ
      <input type="range" min="0.2" max={Math.PI - 0.05} step="0.01" bind:value={phi} />
    </label>
  </div>

  <p class="caption">
    El vector <span style="color:var(--vec)">naranja</span> se transporta paralelamente por el
    triángulo geodésico <span style="color:var(--geo)">azul</span>. Al volver al punto de partida no
    coincide con su posición inicial (<span style="color:var(--vec-ghost)">fantasma</span>): ha girado
    un ángulo igual al <strong>área encerrada</strong>. Arrastra para rotar la esfera.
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
