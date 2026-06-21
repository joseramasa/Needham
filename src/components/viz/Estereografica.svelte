<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  let u = $state(0); // 0 = retícula sobre la esfera · 1 = imagen proyectada en el plano
  let projecting = $state(autoMotion());

  let container;
  let updateFn;

  // Límite superior de latitud: excluye un casquete cerca del polo norte
  // para que el factor t = 1/(1−y) no diverja (y ≤ 0.9).
  const Y_MAX = 0.9;
  const N = new THREE.Vector3(0, 1, 0); // polo norte (centro de proyección)

  // Proyección estereográfica de un punto de la esfera al plano y=0.
  function project(p) {
    const t = 1 / (1 - p.y);
    return new THREE.Vector3(p.x * t, 0, p.z * t);
  }
  function spherePt(lat, lon) {
    const cl = Math.cos(lat);
    return new THREE.Vector3(cl * Math.cos(lon), Math.sin(lat), cl * Math.sin(lon));
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(4.6, 3.4, 5.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3.5;
    controls.maxDistance = 16;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xfff0d8, 0.95);
    dir.position.set(5, 7, 4);
    scene.add(dir);

    // --- Plano y=0 (la pantalla de proyección) ---
    const plane = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 64),
      new THREE.MeshBasicMaterial({ color: 0x161427, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    plane.rotation.x = -Math.PI / 2;
    scene.add(plane);
    const planeRing = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 97 }, (_, i) => {
          const a = (2 * Math.PI * i) / 96;
          return new THREE.Vector3(3.6 * Math.cos(a), 0, 3.6 * Math.sin(a));
        })
      ),
      new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.6 })
    );
    scene.add(planeRing);

    // --- Esfera unidad semitransparente ---
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 48),
      new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.4,
        shininess: 30,
        specular: 0x444466,
      })
    );
    scene.add(sphere);

    // Polo norte (centro de proyección)
    const poleMat = new THREE.MeshBasicMaterial({ color: 0xff7a59 });
    const pole = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 16), poleMat);
    pole.position.copy(N);
    scene.add(pole);

    // --- Retícula: meridianos + paralelos, interpolable esfera → plano ---
    // Cada línea guarda sus puntos sobre la esfera y su imagen proyectada;
    // ambos son colineales con N, así que un simple lerp recorre el rayo.
    const gridLines = []; // { geom, a:Float32Array(sphere), b:Float32Array(plane), n }
    const gridMat = new THREE.LineBasicMaterial({ color: 0x5fb6d6, transparent: true, opacity: 0.8 });
    const gridGroup = new THREE.Group();
    scene.add(gridGroup);

    function addLine(pts) {
      const n = pts.length;
      const a = new Float32Array(n * 3);
      const b = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const q = project(pts[i]);
        a[i * 3] = pts[i].x;
        a[i * 3 + 1] = pts[i].y;
        a[i * 3 + 2] = pts[i].z;
        b[i * 3] = q.x;
        b[i * 3 + 1] = q.y;
        b[i * 3 + 2] = q.z;
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3));
      gridGroup.add(new THREE.Line(geom, gridMat));
      gridLines.push({ geom, a, b, n });
    }

    const LAT_MAX = Math.asin(Y_MAX);
    const LAT_MIN = -Math.PI / 2 + 0.001;
    // Meridianos
    for (let m = 0; m < 16; m++) {
      const lon = (2 * Math.PI * m) / 16;
      const pts = [];
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const lat = LAT_MIN + ((LAT_MAX - LAT_MIN) * i) / steps;
        pts.push(spherePt(lat, lon));
      }
      addLine(pts);
    }
    // Paralelos
    const parLats = [-70, -55, -40, -25, -10, 5, 20, 35, 50, 64].map((d) => (d * Math.PI) / 180);
    for (const lat of parLats) {
      if (lat > LAT_MAX) continue;
      const pts = [];
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        pts.push(spherePt(lat, (2 * Math.PI * i) / steps));
      }
      addLine(pts);
    }

    // --- Rayos tenues desde N hacia algunas imágenes en el plano ---
    const rayMat = new THREE.LineBasicMaterial({ color: 0xff7a59, transparent: true, opacity: 0.22 });
    const rays = new THREE.Group();
    for (let m = 0; m < 8; m++) {
      const lon = (2 * Math.PI * m) / 8;
      for (const latd of [40, 0, -45]) {
        const p = spherePt((latd * Math.PI) / 180, lon);
        const q = project(p);
        rays.add(
          new THREE.Line(new THREE.BufferGeometry().setFromPoints([N.clone(), q]), rayMat)
        );
      }
    }
    scene.add(rays);

    function update(u) {
      for (const L of gridLines) {
        const arr = L.geom.attributes.position.array;
        for (let i = 0; i < L.n * 3; i++) {
          arr[i] = L.a[i] + (L.b[i] - L.a[i]) * u;
        }
        L.geom.attributes.position.needsUpdate = true;
      }
      rays.children.forEach((r) => (r.material.opacity = 0.22 * (1 - u) + 0.05));
      sphere.material.opacity = 0.4 * (1 - 0.5 * u);
    }

    update(u);
    updateFn = (uu) => update(uu);

    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (projecting) {
        u += 0.005;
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

  $effect(() => {
    updateFn?.(u);
  });

  // Factor de escala local del mapa en el ecuador (y=0) y a media latitud.
  const scaleEq = $derived(1 / (1 - 0)); // = 1
  const scaleHi = $derived(1 / (1 - Y_MAX)); // borde del casquete excluido
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Proyectado</span>
      <span class="val">{(u * 100).toFixed(0)}%</span>
    </div>
    <div class="metric">
      <span class="label">Escala en el ecuador 1/(1−y)</span>
      <span class="val">{scaleEq.toFixed(2)}×</span>
    </div>
    <div class="metric hl">
      <span class="label">Escala cerca del polo (y={Y_MAX})</span>
      <span class="val">{scaleHi.toFixed(0)}×</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (projecting = !projecting)}>{projecting ? '⏸ Pausa' : '▶ Proyectar'}</button>
    <button onclick={() => ((u = 0), (projecting = true))}>↺ Reiniciar</button>
    <label>
      Proyección
      <input type="range" min="0" max="1" step="0.001" bind:value={u} oninput={() => (projecting = false)} />
    </label>
  </div>

  <p class="caption">
    Desde el <span style="color:var(--vec)">polo norte</span> cada punto de la esfera se lanza por un
    <span style="color:var(--vec)">rayo</span> hasta el <strong>plano ecuatorial</strong>. La
    <span style="color:var(--geo)">retícula azul</span> de meridianos y paralelos se despliega sobre
    él: el mapa es <strong>conforme</strong> —conserva los ángulos en cada punto— y, lo asombroso,
    <strong>envía circunferencias en circunferencias</strong>. El factor de escala local crece como
    <em>1/(1−y)</em>; por eso excluimos un casquete junto al polo, donde diverge.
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
    background: linear-gradient(180deg, rgba(95, 182, 214, 0.22), var(--panel));
    border: 1px solid var(--geo);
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
