<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let theta0 = $state((55 * Math.PI) / 180); // colatitud del paralelo (desde el polo +y)
  let playing = $state(autoMotion());
  let t = $state(0); // parámetro a lo largo del paralelo
  const speed = 0.012;

  let container;
  let updateFn; // asignada en onMount; la usa el $effect de abajo
  const R = 1.6; // radio visual de la esfera

  // p(t) sobre la esfera unidad (eje +y), colatitud th
  function pAt(th, tt) {
    return new THREE.Vector3(
      Math.sin(th) * Math.cos(tt),
      Math.cos(th),
      Math.sin(th) * Math.sin(tt)
    );
  }
  // velocidad dp/dt
  function vAt(th, tt) {
    return new THREE.Vector3(
      -Math.sin(th) * Math.sin(tt),
      0,
      Math.sin(th) * Math.cos(tt)
    );
  }
  // aceleración d²p/dt²
  function aAt(th, tt) {
    return new THREE.Vector3(
      -Math.sin(th) * Math.cos(tt),
      0,
      -Math.sin(th) * Math.sin(tt)
    );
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

    // --- Paralelo (círculo de latitud) destacado en azul ---
    const parGroup = new THREE.Group();
    scene.add(parGroup);
    const parMat = new THREE.MeshBasicMaterial({ color: 0x5fb6d6 });
    function buildParalelo(th) {
      while (parGroup.children.length) {
        const c = parGroup.children.pop();
        c.geometry?.dispose();
      }
      const pts = [];
      for (let i = 0; i <= 96; i++) {
        const tt = (2 * Math.PI * i) / 96;
        pts.push(pAt(th, tt).multiplyScalar(R));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      parGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.018, 8, true), parMat));
    }

    // --- Flechas: velocidad, aceleración total, componente normal, derivada covariante ---
    const ARR = 0.7;
    // velocidad (naranja)
    const arrV = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), ARR, 0xff7a59, 0.18, 0.1);
    // aceleración total (gris tenue, lo que "no se siente")
    const arrA = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), ARR, 0x9a96b6, 0.16, 0.09);
    arrA.line.material.transparent = true;
    arrA.line.material.opacity = 0.55;
    arrA.cone.material.transparent = true;
    arrA.cone.material.opacity = 0.55;
    // componente normal (gris, la fuerza que obliga la superficie)
    const arrN = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), ARR, 0xffd2c4, 0.16, 0.09);
    arrN.line.material.transparent = true;
    arrN.line.material.opacity = 0.45;
    arrN.cone.material.transparent = true;
    arrN.cone.material.opacity = 0.45;
    // derivada covariante = tangente (azul cian, destacada)
    const arrCov = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), ARR, 0x5fb6d6, 0.22, 0.13);
    scene.add(arrV, arrA, arrN, arrCov);

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x5fb6d6 })
    );
    scene.add(dot);

    buildParalelo(theta0);

    // Escala fija de dibujo para los vectores físicos (la magnitud de a es sin θ₀)
    const ASCALE = 0.9;

    function update(th, tt) {
      const p = pAt(th, tt);
      const o = p.clone().multiplyScalar(R);
      const v = vAt(th, tt);
      const a = aAt(th, tt);
      const n = p.clone(); // normal = p en la esfera unidad
      const aNorm = n.clone().multiplyScalar(a.dot(n)); // (a·n)·n
      const aTan = a.clone().sub(aNorm); // ∇_v v

      dot.position.copy(o);

      arrV.position.copy(o);
      arrV.setDirection(v.clone().normalize());
      arrV.setLength(ARR, 0.18, 0.1);

      // aceleración total parte del punto
      arrA.position.copy(o);
      const aLen = a.length() * ASCALE;
      if (aLen > 1e-4) {
        arrA.setDirection(a.clone().normalize());
        arrA.setLength(Math.max(aLen, 0.05), 0.14, 0.08);
      }

      // componente normal parte del extremo de a_tan para "completar" el paralelogramo
      const tanEnd = o.clone().add(aTan.clone().multiplyScalar(ASCALE));
      arrN.position.copy(tanEnd);
      const nLen = aNorm.length() * ASCALE;
      if (nLen > 1e-4) {
        arrN.setDirection(aNorm.clone().normalize());
        arrN.setLength(Math.max(nLen, 0.02), 0.1, 0.06);
      }

      // derivada covariante (tangente) destacada desde el punto
      arrCov.position.copy(o);
      const cLen = aTan.length() * ASCALE;
      if (cLen > 1e-4) {
        arrCov.setDirection(aTan.clone().normalize());
        arrCov.setLength(Math.max(cLen, 0.04), 0.2, 0.12);
        arrCov.visible = true;
      } else {
        arrCov.visible = false;
      }
    }
    updateFn = (th) => buildParalelo(th);

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (playing) {
        t += speed;
        if (t > 2 * Math.PI) t -= 2 * Math.PI;
      }
      update(theta0, t);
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

  // Reconstruir el paralelo cuando cambie θ₀ (tras el montaje)
  $effect(() => {
    theta0;
    updateFn?.(theta0);
  });

  // --- Lecturas ---
  let deg = $derived(Math.round((theta0 * 180) / Math.PI));
  // curvatura geodésica = |∇_v v| / |v|² = |cot θ₀|
  let kGeo = $derived(Math.abs(1 / Math.tan(theta0)));
  let esGeodesica = $derived(Math.abs(theta0 - Math.PI / 2) < 0.02);
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Colatitud θ₀</span>
      <span class="val">{deg}°</span>
    </div>
    <div class="metric">
      <span class="label">Curvatura geodésica |∇v|/|v|²</span>
      <span class="val">{kGeo.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">¿Geodésica?</span>
      <span class="val">{esGeodesica ? 'Sí (∇=0)' : 'No'}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Reproducir'}</button>
    <button onclick={() => (t = 0)}>↺ Reiniciar</button>
    <label>
      Recorrido
      <input type="range" min="0" max={2 * Math.PI} step="0.01" bind:value={t} oninput={() => (playing = false)} />
    </label>
    <label>
      Colatitud θ₀
      <input type="range" min={(25 * Math.PI) / 180} max={Math.PI / 2} step="0.005" bind:value={theta0} />
    </label>
  </div>

  <p class="caption">
    Un punto recorre un <span style="color:var(--geo)">paralelo</span> (círculo de latitud). Su
    <span style="color:var(--vec)">velocidad</span> y su aceleración total (gris) viven en el espacio
    ambiente; la <strong>derivada covariante</strong>
    <span style="color:var(--geo)">∇<sub>v</sub>v</span> es solo la <strong>proyección tangente</strong>
    de la aceleración —se obtiene <em>derivando y proyectando al plano tangente</em>—, mientras que la
    componente <span style="color:var(--vec-ghost)">normal</span> es lo que la superficie obliga y «no se
    siente». En el ecuador (θ₀=90°) la proyección tangente se anula: ∇<sub>v</sub>v=0, y el paralelo se
    vuelve una <strong>geodésica</strong>. Los <strong>símbolos de Christoffel</strong> Γ son las
    componentes de ∇ en coordenadas: codifican cómo giran los vectores de la base al moverse. El
    transporte paralelo es justamente ∇V=0. Arrastra para rotar.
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
