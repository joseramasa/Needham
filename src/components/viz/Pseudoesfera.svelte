<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // u máximo visible a lo largo de la cúspide (la trompeta tiende a y→∞).
  let uMax = $state(3.0);
  let spin = $state(autoMotion());

  let container;
  let updateFn;
  let setSpin;

  const NU = 90; // a lo largo de la tractrix
  const NV = 96; // alrededor del eje

  const sech = (x) => 1 / Math.cosh(x);

  // Superficie de revolución de la tractrix; eje de revolución = +y.
  // X = ( sech(u)·cos v ,  u − tanh(u) ,  sech(u)·sin v )
  function surf(u, v) {
    const s = sech(u);
    return new THREE.Vector3(s * Math.cos(v), u - Math.tanh(u), s * Math.sin(v));
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.2, 2.2, 3.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 12;
    controls.target.set(0, 1.0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.05);
    dir.position.set(4, 6, 5);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x6688cc, 0.4);
    dir2.position.set(-5, -2, -3);
    scene.add(dir2);

    // --- Malla parametrizada (posiciones generadas a mano) ---
    const geom = new THREE.BufferGeometry();
    const nv = (NU + 1) * (NV + 1);
    const pos = new Float32Array(nv * 3);
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const idx = [];
    for (let i = 0; i < NU; i++) {
      for (let j = 0; j < NV; j++) {
        const a = i * (NV + 1) + j;
        const b = a + 1;
        const c = a + (NV + 1);
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    geom.setIndex(idx);
    const mat = new THREE.MeshPhongMaterial({
      color: 0xb98b3e,
      specular: 0x6a5a30,
      shininess: 40,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const mesh = new THREE.Mesh(geom, mat);
    scene.add(mesh);

    // Retícula tenue por encima de la superficie
    const wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(geom),
      new THREE.LineBasicMaterial({ color: 0x3a3450, transparent: true, opacity: 0.25 })
    );
    scene.add(wire);

    // --- Un meridiano resaltado: es una geodésica (constante v) ---
    const geoMat = new THREE.LineBasicMaterial({ color: 0xff7a59, linewidth: 2 });
    const geoLine = new THREE.Line(new THREE.BufferGeometry(), geoMat);
    scene.add(geoLine);

    // --- Dos "círculos" (paralelos, constante u) ---
    const ringMat = new THREE.LineBasicMaterial({ color: 0x5fb6d6, transparent: true, opacity: 0.9 });
    const ringA = new THREE.LineLoop(new THREE.BufferGeometry(), ringMat);
    const ringB = new THREE.LineLoop(new THREE.BufferGeometry(), ringMat);
    scene.add(ringA, ringB);

    function ringPts(u) {
      return Array.from({ length: NV + 1 }, (_, j) => surf(u, (2 * Math.PI * j) / NV));
    }

    function update(uMax) {
      const p = geom.attributes.position.array;
      for (let i = 0; i <= NU; i++) {
        const u = (uMax * i) / NU;
        for (let j = 0; j <= NV; j++) {
          const v = (2 * Math.PI * j) / NV;
          const P = surf(u, v);
          const k = (i * (NV + 1) + j) * 3;
          p[k] = P.x;
          p[k + 1] = P.y;
          p[k + 2] = P.z;
        }
      }
      geom.attributes.position.needsUpdate = true;
      geom.computeVertexNormals();

      // refresca la retícula
      wire.geometry.dispose();
      wire.geometry = new THREE.WireframeGeometry(geom);

      // meridiano-geodésica en v=0
      geoLine.geometry.setFromPoints(
        Array.from({ length: NU + 1 }, (_, i) => surf((uMax * i) / NU, 0))
      );
      // dos paralelos
      ringA.geometry.setFromPoints(ringPts(uMax * 0.18));
      ringB.geometry.setFromPoints(ringPts(uMax * 0.62));
    }

    update(uMax);
    updateFn = (um) => update(um);

    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      controls.update();
      renderer.render(scene, camera);
    }
    controls.autoRotate = spin;
    controls.autoRotateSpeed = 0.9;
    setSpin = (s) => (controls.autoRotate = s);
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
    updateFn?.(uMax);
  });

  $effect(() => {
    setSpin?.(spin);
  });
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric hl">
      <span class="label">Curvatura de Gauss</span>
      <span class="val">K = −1</span>
    </div>
    <div class="metric">
      <span class="label">Constante en toda la superficie</span>
      <span class="val">✓</span>
    </div>
    <div class="metric">
      <span class="label">Longitud de la trompeta (u)</span>
      <span class="val">{uMax.toFixed(1)}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (spin = !spin)}>{spin ? '⏸ Pausa' : '▶ Girar'}</button>
    <label>
      Longitud (u)
      <input type="range" min="1" max="4" step="0.05" bind:value={uMax} />
    </label>
  </div>

  <p class="caption">
    La <strong>pseudoesfera</strong> es la superficie de revolución de la <em>tractrix</em> en torno
    al <span style="color:var(--ink-dim)">eje vertical</span>. Tiene <strong>curvatura de Gauss
    constante <span style="color:var(--vec)">K = −1</span></strong>: es un modelo físico real del
    plano hiperbólico. Los <span style="color:var(--geo)">círculos azules</span> son paralelos y el
    <span style="color:var(--vec)">meridiano naranja</span> es una geodésica. Pero el modelo es
    <strong>incompleto</strong>: tiene un <em>borde</em> (la boca, donde el radio vale 1) y una
    cúspide infinita. Por eso, para representar <em>todo</em> el plano hiperbólico se recurre a mapas
    como el <strong>disco de Poincaré</strong>.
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
    background: linear-gradient(180deg, rgba(255, 122, 89, 0.22), var(--panel));
    border: 1px solid var(--vec);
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
