<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // Curvaturas principales (en el origen de z = ½(k1 x² + k2 y²)).
  let k1 = $state(1.0);
  let k2 = $state(-1.0);
  let phi = $state(0); // dirección del plano normal
  let spinning = $state(autoMotion());

  let container;
  let setSurfaceFn; // asignada en onMount

  const HALF = 1.25; // semiancho del parche
  const SEG = 48;

  function kappa(a, b, f) {
    return a * Math.cos(f) ** 2 + b * Math.sin(f) ** 2; // fórmula de Euler
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(2.6, 2.4, 3.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2;
    controls.maxDistance = 9;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dir.position.set(4, 6, 5);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x8899ff, 0.4);
    dir2.position.set(-4, -2, -3);
    scene.add(dir2);

    // --- Superficie z = ½(k1 x² + k2 y²) ---
    const geo = new THREE.PlaneGeometry(2 * HALF, 2 * HALF, SEG, SEG);
    const base = geo.attributes.position.array.slice(); // x,y,0 originales
    const surfMat = new THREE.MeshPhongMaterial({
      color: 0x6b5a8a,
      transparent: true,
      opacity: 0.92,
      shininess: 40,
      specular: 0x445,
      side: THREE.DoubleSide,
      flatShading: false,
    });
    const surf = new THREE.Mesh(geo, surfMat);
    scene.add(surf);
    const wire = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0x9b8bc0, wireframe: true, transparent: true, opacity: 0.18 })
    );
    scene.add(wire);

    function setSurface(a, b) {
      const p = geo.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const x = base[i],
          y = base[i + 1];
        p[i + 2] = 0.5 * (a * x * x + b * y * y);
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    }

    // --- Punto P y normal ---
    const P = new THREE.Vector3(0, 0, 0);
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), new THREE.MeshBasicMaterial({ color: 0xece7df })));
    const normal = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), P, 0.9, 0xece7df, 0.14, 0.08);
    scene.add(normal);

    // --- Direcciones principales (x = k1, y = k2) ---
    const dirK1 = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), P, HALF, 0xff7a59, 0.12, 0.08);
    const dirK2 = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), P, HALF, 0x5fb6d6, 0.12, 0.08);
    scene.add(dirK1, dirK2);

    // --- Plano de corte (cuchilla) ---
    const planeGeo = new THREE.BufferGeometry();
    planeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 3), 3));
    planeGeo.setIndex([0, 1, 2, 0, 2, 3]);
    const plane = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({ color: 0xd9b46a, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
    );
    scene.add(plane);

    // --- Curva de sección normal ---
    const secGeo = new THREE.BufferGeometry();
    const SECN = 80;
    secGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SECN + 1) * 3), 3));
    const section = new THREE.Line(secGeo, new THREE.LineBasicMaterial({ color: 0xd9b46a }));
    scene.add(section);

    // --- Círculo osculador ---
    const circGeo = new THREE.BufferGeometry();
    const CIRCN = 72;
    circGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((CIRCN + 1) * 3), 3));
    const circle = new THREE.Line(circGeo, new THREE.LineBasicMaterial({ color: 0xffd2c4 }));
    scene.add(circle);

    setSurface(k1, k2);
    setSurfaceFn = setSurface;

    function updateDynamic() {
      const f = phi;
      const d = new THREE.Vector3(Math.cos(f), Math.sin(f), 0);
      const z = new THREE.Vector3(0, 0, 1);
      const k = kappa(k1, k2, f);

      // cuchilla (cuadrilátero que contiene el eje z y la dirección d)
      const W = HALF + 0.05;
      const Hup = Math.max(0.55, 0.5 * Math.abs(k) * W * W + 0.25);
      const corners = [
        d.clone().multiplyScalar(-W).addScaledVector(z, -Hup),
        d.clone().multiplyScalar(W).addScaledVector(z, -Hup),
        d.clone().multiplyScalar(W).addScaledVector(z, Hup),
        d.clone().multiplyScalar(-W).addScaledVector(z, Hup),
      ];
      const pp = planeGeo.attributes.position.array;
      corners.forEach((c, i) => {
        pp[i * 3] = c.x;
        pp[i * 3 + 1] = c.y;
        pp[i * 3 + 2] = c.z;
      });
      planeGeo.attributes.position.needsUpdate = true;

      // sección normal: (t cosφ, t sinφ, ½ κ t²)
      const sp = secGeo.attributes.position.array;
      for (let i = 0; i <= SECN; i++) {
        const t = (i / SECN) * 2 * W - W;
        sp[i * 3] = t * Math.cos(f);
        sp[i * 3 + 1] = t * Math.sin(f);
        sp[i * 3 + 2] = 0.5 * k * t * t;
      }
      secGeo.attributes.position.needsUpdate = true;

      // círculo osculador: radio 1/|κ|, centro (0,0,1/κ)
      const absk = Math.abs(k);
      if (absk > 0.12) {
        circle.visible = true;
        const R = 1 / absk;
        const sgn = Math.sign(k);
        const cp = circGeo.attributes.position.array;
        for (let i = 0; i <= CIRCN; i++) {
          const s = (i / CIRCN) * 2 * Math.PI;
          // c + R(cos s · (0,0,-sgn) + sin s · d)
          cp[i * 3] = R * Math.sin(s) * d.x;
          cp[i * 3 + 1] = R * Math.sin(s) * d.y;
          cp[i * 3 + 2] = 1 / k + R * Math.cos(s) * -sgn;
        }
        circGeo.attributes.position.needsUpdate = true;
      } else {
        circle.visible = false;
      }
    }

    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (spinning) {
        phi += 0.012;
        if (phi > Math.PI * 2) phi -= Math.PI * 2;
      }
      updateDynamic();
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

  // recalcular superficie al cambiar k1/k2
  $effect(() => {
    setSurfaceFn?.(k1, k2);
  });

  const kphi = $derived(kappa(k1, k2, phi));
  const K = $derived(k1 * k2);
  const H = $derived((k1 + k2) / 2);
  const tipo = $derived(
    K > 0.03 ? 'Elíptico · cúpula' : K < -0.03 ? 'Hiperbólico · silla' : 'Parabólico / plano'
  );
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">κ(φ) sección actual</span>
      <span class="val">{kphi.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label"><span style="color:var(--vec)">κ₁</span> · <span style="color:var(--geo)">κ₂</span></span>
      <span class="val">{k1.toFixed(1)} · {k2.toFixed(1)}</span>
    </div>
    <div class="metric hl">
      <span class="label">K = κ₁κ₂ · {tipo}</span>
      <span class="val">{K.toFixed(2)}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (spinning = !spinning)}>{spinning ? '⏸' : '▶'} Girar plano</button>
    <span class="presets">
      <button onclick={() => ((k1 = 1), (k2 = 1))}>Cúpula</button>
      <button onclick={() => ((k1 = 1), (k2 = 0))}>Cilindro</button>
      <button onclick={() => ((k1 = 1), (k2 = -1))}>Silla</button>
      <button onclick={() => ((k1 = 0), (k2 = 0))}>Plano</button>
    </span>
    <label>
      κ₁
      <input type="range" min="-1.5" max="1.5" step="0.1" bind:value={k1} />
    </label>
    <label>
      κ₂
      <input type="range" min="-1.5" max="1.5" step="0.1" bind:value={k2} />
    </label>
  </div>

  <p class="caption">
    El <span style="color:var(--brass)">plano normal</span> gira en torno a la
    <span style="color:var(--ink)">normal</span>; la <span style="color:var(--brass)">sección</span> y
    su <span style="color:var(--vec-ghost)">círculo osculador</span> muestran la curvatura en cada
    dirección. Es máxima/mínima a lo largo de las <strong>direcciones principales</strong>
    (<span style="color:var(--vec)">κ₁</span>, <span style="color:var(--geo)">κ₂</span>). El producto
    <strong>K = κ₁κ₂</strong> da el signo: cúpula (K&gt;0), cilindro (K=0), silla (K&lt;0).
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
    gap: 0.7rem;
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
    padding: 0.4rem 0.8rem;
    border-radius: 6px;
    cursor: pointer;
    font-family: var(--font-sans);
    font-size: 0.82rem;
  }
  .controls button:hover {
    background: var(--curtain-bright);
  }
  .presets {
    display: inline-flex;
    gap: 0.35rem;
  }
  .presets button {
    background: var(--panel);
    font-size: 0.78rem;
    padding: 0.35rem 0.6rem;
  }
  .presets button:hover {
    background: var(--line);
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
    width: 120px;
    accent-color: var(--brass);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.4rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
