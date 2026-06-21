<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // Poincaré–Hopf: la suma de los índices de los ceros de un campo tangente = χ.
  // Esfera (χ=2): imposible peinarla sin remolinos. Toro (χ=0): se peina liso.
  let shape = $state('esfera');
  let spinning = $state(autoMotion());
  let rebuildFn;
  let container;

  const R = 1.5; // esfera
  const R0 = 1.15,
    rr = 0.5; // toro

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.2, 2.4, 4.0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 10;

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dl = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dl.position.set(4, 6, 5);
    scene.add(dl);

    const group = new THREE.Group();
    scene.add(group);

    function clear() {
      while (group.children.length) {
        const c = group.children.pop();
        c.geometry?.dispose();
        c.material?.dispose();
      }
    }

    // distribución uniforme en la esfera (Fibonacci)
    function fib(n) {
      const pts = [];
      const ga = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < n; i++) {
        const y = 1 - (2 * (i + 0.5)) / n;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = ga * i;
        pts.push(new THREE.Vector3(rad * Math.cos(th), y, rad * Math.sin(th)));
      }
      return pts;
    }

    function build(which) {
      clear();
      const hairPos = [];
      const hairCol = [];
      const cGold = new THREE.Color(0xd9b46a);
      const cDim = new THREE.Color(0x7a6f4f);

      if (which === 'esfera') {
        const surf = new THREE.Mesh(
          new THREE.SphereGeometry(R, 48, 36),
          new THREE.MeshPhongMaterial({ color: 0x2a2740, transparent: true, opacity: 0.85, shininess: 30, specular: 0x444466 })
        );
        group.add(surf);
        const down = new THREE.Vector3(0, -1, 0);
        for (const p of fib(700)) {
          // campo tangente "hacia el sur": proyección de -y al plano tangente
          const v = down.clone().addScaledVector(p, -down.dot(p)); // down - (down·p)p
          const len = v.length(); // → 0 en los polos (remolinos)
          const a = p.clone().multiplyScalar(R);
          const b = a.clone().addScaledVector(v, 0.42 * R);
          hairPos.push(a.x, a.y, a.z, b.x, b.y, b.z);
          const col = cDim.clone().lerp(cGold, Math.min(1, len * 1.3));
          hairCol.push(col.r, col.g, col.b, col.r, col.g, col.b);
        }
        // singularidades en los polos (índice +1 cada una)
        for (const s of [1, -1]) {
          const m = new THREE.Mesh(
            new THREE.SphereGeometry(0.1, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0xff7a59 })
          );
          m.position.set(0, s * R, 0);
          group.add(m);
        }
      } else {
        const surf = new THREE.Mesh(
          new THREE.TorusGeometry(R0, rr, 24, 60),
          new THREE.MeshPhongMaterial({ color: 0x2a2740, transparent: true, opacity: 0.85, shininess: 30, specular: 0x444466 })
        );
        surf.rotation.x = Math.PI / 2;
        group.add(surf);
        // campo tangente a lo largo de φ (toroidal): nunca se anula → se peina liso
        for (let i = 0; i < 40; i++) {
          const phi = (2 * Math.PI * i) / 40;
          for (let j = 0; j < 16; j++) {
            const th = (2 * Math.PI * j) / 16;
            const ct = Math.cos(th),
              st = Math.sin(th);
            const cf = Math.cos(phi),
              sf = Math.sin(phi);
            const p = new THREE.Vector3((R0 + rr * ct) * cf, rr * st, (R0 + rr * ct) * sf);
            const tang = new THREE.Vector3(-(R0 + rr * ct) * sf, 0, (R0 + rr * ct) * cf).normalize();
            const b = p.clone().addScaledVector(tang, 0.34);
            hairPos.push(p.x, p.y, p.z, b.x, b.y, b.z);
            hairCol.push(cGold.r, cGold.g, cGold.b, cGold.r, cGold.g, cGold.b);
          }
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(hairPos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(hairCol, 3));
      group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true })));
    }

    build(shape);
    rebuildFn = build;

    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (spinning) group.rotation.y += 0.004;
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
    rebuildFn?.(shape);
  });

  const chi = $derived(shape === 'esfera' ? 2 : 0);
  const sing = $derived(shape === 'esfera' ? 2 : 0);
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Singularidades</span>
      <span class="val">{sing}</span>
    </div>
    <div class="metric">
      <span class="label">Σ índices</span>
      <span class="val">{chi}</span>
    </div>
    <div class="metric hl">
      <span class="label">Característica de Euler χ</span>
      <span class="val">{chi}</span>
    </div>
  </div>

  <div class="controls">
    <button class:active={shape === 'esfera'} onclick={() => (shape = 'esfera')}>Esfera (χ=2)</button>
    <button class:active={shape === 'toro'} onclick={() => (shape = 'toro')}>Toro (χ=0)</button>
    <button onclick={() => (spinning = !spinning)}>{spinning ? '⏸' : '▶'} Girar</button>
  </div>

  <p class="caption">
    Cada pelo es un vector tangente. En la <strong>esfera</strong> es imposible peinarlos todos sin
    dejar <span style="color:var(--vec)">remolinos</span>: el campo <em>tiene</em> que anularse en
    algún sitio (aquí, los dos polos). En el <strong>toro</strong> sí se puede peinar liso, sin un solo
    cero. El <strong>teorema de Poincaré–Hopf</strong> lo explica: la suma de los índices de los ceros
    de cualquier campo tangente es la característica de Euler χ — el mismo invariante topológico que
    gobierna la curvatura total (Gauss–Bonnet).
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
    font-size: 1.5rem;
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
    background: var(--panel);
    color: var(--ink);
    border: 1px solid var(--line);
    padding: 0.45rem 0.9rem;
    border-radius: 6px;
    cursor: pointer;
    font-family: var(--font-sans);
    font-size: 0.85rem;
  }
  .controls button.active {
    background: var(--curtain);
    border-color: var(--curtain-bright);
  }
  .controls button:hover {
    border-color: var(--ink-faint);
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.4rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
