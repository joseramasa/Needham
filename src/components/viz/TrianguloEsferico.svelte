<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

  // --- Estado reactivo (Svelte 5 runes) ---
  // theta = colatitud de B y C (cuánto bajan desde el polo)
  // dphi  = diferencia de longitud entre B y C (= apertura del triángulo en A)
  let theta = $state(1.1);
  let dphi = $state(1.6);

  let container;
  let rebuildFn; // asignada en onMount; la usa el $effect

  const R = 1.6; // radio visual de la esfera

  // Vértices del triángulo geodésico sobre la esfera unidad.
  // A en el polo norte; B y C en la misma colatitud, longitudes simétricas.
  const A = new THREE.Vector3(0, 1, 0);
  function vertexB(th, dp) {
    return new THREE.Vector3(Math.sin(th) * Math.cos(-dp / 2), Math.cos(th), Math.sin(th) * Math.sin(-dp / 2));
  }
  function vertexC(th, dp) {
    return new THREE.Vector3(Math.sin(th) * Math.cos(dp / 2), Math.cos(th), Math.sin(th) * Math.sin(dp / 2));
  }

  function verts(th, dp) {
    return [A.clone(), vertexB(th, dp), vertexC(th, dp)];
  }

  // Ángulo interior en V entre los vecinos U y W.
  // Tangente al arco V->X en V: t = normalize( normalize(V×X) × V ).
  function tangentAt(V, X) {
    const n = new THREE.Vector3().crossVectors(V, X).normalize();
    return new THREE.Vector3().crossVectors(n, V).normalize();
  }
  function interiorAngle(V, U, W) {
    const tU = tangentAt(V, U);
    const tW = tangentAt(V, W);
    return Math.acos(THREE.MathUtils.clamp(tU.dot(tW), -1, 1));
  }

  // Los tres ángulos interiores (en radianes) del triángulo A-B-C.
  function angles(th, dp) {
    const [a, b, c] = verts(th, dp);
    return [interiorAngle(a, b, c), interiorAngle(b, c, a), interiorAngle(c, a, b)];
  }

  // Arco de círculo máximo de P a Q como curva (girando P en torno a P×Q).
  function arcCurve(P, Q, segs = 64) {
    const axis = new THREE.Vector3().crossVectors(P, Q).normalize();
    const angle = Math.acos(THREE.MathUtils.clamp(P.dot(Q), -1, 1));
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (angle * i) / segs;
      pts.push(P.clone().applyAxisAngle(axis, a).multiplyScalar(R));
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

    // --- Triángulo geodésico (aristas + casquete relleno + vértices) ---
    const triGroup = new THREE.Group();
    scene.add(triGroup);
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x5fb6d6 });
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0x5fb6d6,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const vertMat = new THREE.MeshBasicMaterial({ color: 0xff7a59 });

    // Triángulo esférico relleno: malla curva que sigue la superficie.
    function fillGeometry(th, dp) {
      const [a, b, c] = verts(th, dp);
      const N = 18;
      const positions = [];
      const indices = [];
      // interpolación baricéntrica sobre la esfera (slerp aproximado por normalización)
      const slerp = (P, Q, t) => P.clone().lerp(Q, t).normalize();
      const rows = [];
      for (let i = 0; i <= N; i++) {
        const ti = i / N;
        const left = slerp(a, b, ti);
        const right = slerp(a, c, ti);
        const row = [];
        const cols = Math.max(i, 1);
        for (let j = 0; j <= cols; j++) {
          const tj = i === 0 ? 0 : j / cols;
          row.push(slerp(left, right, tj).multiplyScalar(R));
        }
        rows.push(row);
      }
      let offset = 0;
      const rowStart = [];
      for (let i = 0; i <= N; i++) {
        rowStart.push(offset);
        for (const p of rows[i]) {
          positions.push(p.x, p.y, p.z);
          offset++;
        }
      }
      for (let i = 1; i <= N; i++) {
        const top = rowStart[i - 1];
        const bot = rowStart[i];
        const topLen = rows[i - 1].length;
        const botLen = rows[i].length;
        // triangula la franja entre dos filas de longitudes consecutivas
        for (let j = 0; j < botLen - 1; j++) {
          const tA = top + Math.min(j, topLen - 1);
          const tB = top + Math.min(j + 1, topLen - 1);
          const bA = bot + j;
          const bB = bot + j + 1;
          indices.push(bA, bB, tB);
          if (tA !== tB) indices.push(bA, tB, tA);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setIndex(indices);
      return g;
    }

    function rebuild(th, dp) {
      while (triGroup.children.length) {
        const c = triGroup.children.pop();
        c.geometry?.dispose();
      }
      const [a, b, c] = verts(th, dp);
      // aristas
      for (const [P, Q] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        triGroup.add(new THREE.Mesh(new THREE.TubeGeometry(arcCurve(P, Q), 64, 0.022, 8, false), edgeMat));
      }
      // relleno
      triGroup.add(new THREE.Mesh(fillGeometry(th, dp), fillMat));
      // vértices
      for (const V of [a, b, c]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), vertMat);
        dot.position.copy(V.clone().multiplyScalar(R));
        triGroup.add(dot);
      }
    }

    rebuild(theta, dphi);
    rebuildFn = rebuild;

    // --- Bucle de animación (solo cámara) ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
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

  // Reconstruir el triángulo al cambiar los sliders (tras el montaje).
  $effect(() => {
    theta;
    dphi;
    rebuildFn?.(theta, dphi);
  });

  // --- Lecturas ---
  const DEG = 180 / Math.PI;
  let angs = $derived(angles(theta, dphi)); // [α, β, γ] en radianes
  let sum = $derived(angs[0] + angs[1] + angs[2]);
  let excess = $derived(sum - Math.PI); // = área en la esfera unidad (Girard)
  let aDeg = $derived(Math.round(angs[0] * DEG));
  let bDeg = $derived(Math.round(angs[1] * DEG));
  let cDeg = $derived(Math.round(angs[2] * DEG));
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Ángulos α, β, γ</span>
      <span class="val">{aDeg}° · {bDeg}° · {cDeg}°</span>
    </div>
    <div class="metric">
      <span class="label">Suma de ángulos</span>
      <span class="val">{Math.round(sum * DEG)}°</span>
    </div>
    <div class="metric">
      <span class="label">Plano sería</span>
      <span class="val">180°</span>
    </div>
    <div class="metric hl">
      <span class="label">Exceso = Área</span>
      <span class="val">{Math.round(excess * DEG)}° · {excess.toFixed(2)} sr</span>
    </div>
  </div>

  <div class="controls">
    <label>
      Apertura en A
      <input type="range" min="0.2" max="2.8" step="0.01" bind:value={dphi} />
    </label>
    <label>
      Altura de B y C
      <input type="range" min="0.25" max="1.45" step="0.01" bind:value={theta} />
    </label>
  </div>

  <p class="caption">
    Triángulo geodésico <span style="color:var(--geo)">azul</span> sobre la esfera unidad: sus tres
    lados son arcos de círculo máximo y los <span style="color:var(--vec)">vértices</span> se mueven con
    los controles. En el plano los ángulos sumarían exactamente 180°; en la esfera suman
    <em>más</em>. Y el <strong>exceso angular</strong> —lo que se pasan de 180°— es justo el
    <strong>área</strong> del triángulo (teorema de Girard). Es el Gauss–Bonnet local con
    curvatura constante <em>K = 1</em>: el área encerrada <em>es</em> la curvatura total.
    Arrastra para girar la esfera.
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
    font-size: 1.3rem;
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
