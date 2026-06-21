<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  let kappa = $state(0); // curvatura del doblado (κ₁); R = 1/κ
  let rolling = $state(autoMotion());

  let container;
  const L = 2.4; // largo (dirección que se enrolla)
  const Wd = 1.6; // ancho (dirección del eje, recta)
  const KMAX = 2.2;

  // Puntos para la geodésica (en coords intrínsecas u,v)
  const A = { u: -0.9, v: -0.45 };
  const B = { u: 0.95, v: 0.5 };
  const distAB = Math.hypot(B.u - A.u, B.v - A.v);

  // Mapa isométrico de doblado: (u,v) → cilindro de radio 1/κ
  function bend(u, v, k) {
    if (Math.abs(k) < 1e-4) return new THREE.Vector3(u, v, 0);
    return new THREE.Vector3((1 / k) * Math.sin(k * u), v, (1 / k) * (1 - Math.cos(k * u)));
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0.4, 2.0, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 11;
    controls.target.set(0, 0.4, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dl = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dl.position.set(4, 6, 5);
    scene.add(dl);
    const dl2 = new THREE.DirectionalLight(0x8899ff, 0.35);
    dl2.position.set(-4, -2, -3);
    scene.add(dl2);

    // ---- IZQUIERDA: la hoja que se dobla (K = 0) ----
    const sheet = new THREE.Group();
    sheet.position.set(-1.7, 0, 0);
    scene.add(sheet);

    const SU = 64,
      SV = 28;
    const geo = new THREE.PlaneGeometry(L, Wd, SU, SV);
    const base = geo.attributes.position.array.slice();
    const sheetMat = new THREE.MeshPhongMaterial({
      color: 0x3f8aa6,
      transparent: true,
      opacity: 0.95,
      shininess: 40,
      specular: 0x335,
      side: THREE.DoubleSide,
    });
    const sheetMesh = new THREE.Mesh(geo, sheetMat);
    sheet.add(sheetMesh);
    const wire = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0xbfe6f0, wireframe: true, transparent: true, opacity: 0.16 })
    );
    sheet.add(wire);

    // geodésica + extremos sobre la hoja
    const segGeo = new THREE.BufferGeometry();
    const SEGN = 48;
    segGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEGN + 1) * 3), 3));
    const seg = new THREE.Line(segGeo, new THREE.LineBasicMaterial({ color: 0xd9b46a }));
    sheet.add(seg);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xece7df });
    const dotA = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), dotMat);
    const dotB = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), dotMat);
    sheet.add(dotA, dotB);

    function updateSheet(k) {
      const p = geo.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const q = bend(base[i], base[i + 1], k);
        p[i] = q.x;
        p[i + 1] = q.y;
        p[i + 2] = q.z;
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();

      const sp = segGeo.attributes.position.array;
      for (let i = 0; i <= SEGN; i++) {
        const t = i / SEGN;
        const q = bend(A.u + (B.u - A.u) * t, A.v + (B.v - A.v) * t, k);
        sp[i * 3] = q.x;
        sp[i * 3 + 1] = q.y;
        sp[i * 3 + 2] = q.z + 0.01;
      }
      segGeo.attributes.position.needsUpdate = true;
      dotA.position.copy(bend(A.u, A.v, k));
      dotB.position.copy(bend(B.u, B.v, k));
    }

    // ---- DERECHA: la esfera que no se puede aplanar (K > 0) ----
    const sphere = new THREE.Group();
    sphere.position.set(1.9, 0.35, 0);
    scene.add(sphere);
    sphere.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 48, 36),
        new THREE.MeshPhongMaterial({ color: 0xa8324a, shininess: 50, specular: 0x553 })
      )
    );
    const sgrid = new THREE.LineBasicMaterial({ color: 0xffc7d2, transparent: true, opacity: 0.3 });
    for (let kk = 1; kk < 6; kk++) {
      const lat = (Math.PI * kk) / 6 - Math.PI / 2;
      const r = 0.92 * Math.cos(lat),
        y = 0.92 * Math.sin(lat);
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (2 * Math.PI * i) / 48;
        pts.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
      }
      sphere.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), sgrid));
    }

    updateSheet(kappa);

    let raf,
      dirSign = 1;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (rolling) {
        kappa += dirSign * 0.01;
        if (kappa >= KMAX) {
          kappa = KMAX;
          dirSign = -1;
        } else if (kappa <= 0) {
          kappa = 0;
          dirSign = 1;
        }
      }
      updateSheet(kappa);
      sphere.rotation.y += 0.004;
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

  const k1 = $derived(kappa);
  const K = $derived(kappa * 0); // κ₂ ≡ 0  ⇒  K ≡ 0
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Hoja: <span style="color:var(--vec)">κ₁</span> · <span style="color:var(--geo)">κ₂</span></span>
      <span class="val">{k1.toFixed(2)} · 0.00</span>
    </div>
    <div class="metric">
      <span class="label">Distancia intrínseca A–B</span>
      <span class="val">{distAB.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">K de la hoja (se conserva)</span>
      <span class="val">{K.toFixed(2)}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (rolling = !rolling)}>{rolling ? '⏸ Pausa' : '▶ Enrollar'}</button>
    <label>
      Doblado κ₁
      <input type="range" min="0" max={KMAX} step="0.01" bind:value={kappa} oninput={() => (rolling = false)} />
    </label>
    <span class="legend">
      <span class="sw" style="background:#3f8aa6"></span> papel · K=0
      <span class="sw" style="background:#a8324a; margin-left:.8rem"></span> esfera · K&gt;0
    </span>
  </div>

  <p class="caption">
    <strong>Doblar es gratis.</strong> Al enrollar el <span style="color:#7fcbe0">papel</span> en un
    cilindro, su curvatura principal <span style="color:var(--vec)">κ₁</span> crece, pero la otra,
    <span style="color:var(--geo)">κ₂</span>, sigue siendo cero — la <span style="color:var(--brass)"
      >geodésica</span
    > y todas las distancias no cambian. Por eso <strong>K = κ₁κ₂ ≡ 0</strong>: la curvatura de Gauss
    no se entera de que has doblado. La <span style="color:#e89aa8">esfera</span>, en cambio, tiene
    K&gt;0 en todas partes; aplanarla exigiría llevar su K a cero, y eso <em>obliga</em> a estirar o
    rasgar. Eso es el <em>Theorema Egregium</em>.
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
    background: linear-gradient(180deg, rgba(63, 138, 166, 0.32), var(--panel));
    border: 1px solid #3f8aa6;
  }
  .metric .label {
    display: block;
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-faint);
  }
  .metric .val {
    font-size: 1.45rem;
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
  .legend {
    display: inline-flex;
    align-items: center;
    font-size: 0.78rem;
    color: var(--ink-faint);
  }
  .legend .sw {
    display: inline-block;
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 3px;
    margin-right: 0.3rem;
    vertical-align: middle;
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.4rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
