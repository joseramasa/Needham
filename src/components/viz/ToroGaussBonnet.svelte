<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // Gauss–Bonnet global: la curvatura total ∮K dA = 2πχ depende solo de la
  // topología (nº de asas), no de la forma. Toro: χ=0 → total 0; lo positivo de
  // fuera cancela lo negativo de dentro. Esfera: χ=2 → total 4π.
  let shape = $state('toro'); // 'toro' | 'esfera'
  let spinning = $state(autoMotion());

  let container;
  let setShapeFn; // asignada en onMount

  // Toro
  const R = 2.0; // radio mayor (toroidal)
  const r = 0.8; // radio menor (poloidal)
  // Esfera
  const A = 1.5; // radio de la esfera de Gauss-Bonnet (su valor no altera el total)

  const NU = 110; // segmentos poloidales (θ)
  const NV = 150; // segmentos toroidales (φ)

  // Colores por signo de K
  const cBlue = new THREE.Color(0x5fb6d6); // --geo, K>0
  const cOrange = new THREE.Color(0xff7a59); // --vec, K<0
  const cGray = new THREE.Color(0x55525f); // neutro, K≈0

  // mapea t = signo·intensidad de K en [-1,1] a un color
  function colorFor(t) {
    if (t >= 0) return cGray.clone().lerp(cBlue, Math.min(1, t));
    return cGray.clone().lerp(cOrange, Math.min(1, -t));
  }

  // Curvatura total numérica (suma sobre la malla del integrando K·dA)
  function totalToro() {
    // K·dA = cosθ · dθ dφ  ⇒  ∫∫ cosθ dθ dφ sobre [0,2π]² = 0
    const dθ = (2 * Math.PI) / NU;
    const dφ = (2 * Math.PI) / NV;
    let s = 0;
    for (let i = 0; i < NU; i++) {
      const θ = (i + 0.5) * dθ;
      s += Math.cos(θ) * dθ * dφ * NV; // suma en φ es NV veces el mismo término
    }
    return s;
  }
  function totalEsfera() {
    // K = 1/A² constante, dA = A² sinψ dψ dφ ⇒ ∫∫ sinψ dψ dφ = 4π
    return 4 * Math.PI;
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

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
    controls.minDistance = 3;
    controls.maxDistance = 14;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dir = new THREE.DirectionalLight(0xfff0d8, 0.9);
    dir.position.set(5, 6, 4);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x8899ff, 0.35);
    dir2.position.set(-4, -3, -4);
    scene.add(dir2);

    const group = new THREE.Group();
    scene.add(group);

    const mat = new THREE.MeshPhongMaterial({
      vertexColors: true,
      shininess: 35,
      specular: 0x333344,
      side: THREE.DoubleSide,
      flatShading: false,
    });

    // --- Geometría del toro coloreada por signo de K ---
    function buildToro() {
      const geo = new THREE.BufferGeometry();
      const nv = (NU + 1) * (NV + 1);
      const pos = new Float32Array(nv * 3);
      const nor = new Float32Array(nv * 3);
      const col = new Float32Array(nv * 3);
      for (let i = 0; i <= NU; i++) {
        const θ = (2 * Math.PI * i) / NU; // poloidal
        const ct = Math.cos(θ),
          st = Math.sin(θ);
        const K = ct / (r * (R + r * ct)); // curvatura de Gauss
        const c = colorFor(ct); // signo de K = signo de cosθ
        for (let j = 0; j <= NV; j++) {
          const φ = (2 * Math.PI * j) / NV; // toroidal
          const cf = Math.cos(φ),
            sf = Math.sin(φ);
          const k = (i * (NV + 1) + j) * 3;
          // P(θ,φ)
          pos[k] = (R + r * ct) * cf;
          pos[k + 1] = r * st;
          pos[k + 2] = (R + r * ct) * sf;
          // normal unitaria saliente
          nor[k] = ct * cf;
          nor[k + 1] = st;
          nor[k + 2] = ct * sf;
          col[k] = c.r;
          col[k + 1] = c.g;
          col[k + 2] = c.b;
        }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const idx = [];
      for (let i = 0; i < NU; i++) {
        for (let j = 0; j < NV; j++) {
          const a = i * (NV + 1) + j;
          const b = a + 1;
          const cc = a + (NV + 1);
          const d = cc + 1;
          idx.push(a, cc, b, b, cc, d);
        }
      }
      geo.setIndex(idx);
      return geo;
    }

    // --- Esfera: K=1/A² constante (todo azul) ---
    function buildEsfera() {
      const geo = new THREE.BufferGeometry();
      const nv = (NU + 1) * (NV + 1);
      const pos = new Float32Array(nv * 3);
      const nor = new Float32Array(nv * 3);
      const col = new Float32Array(nv * 3);
      const c = colorFor(1); // K>0 en todas partes
      for (let i = 0; i <= NU; i++) {
        const ψ = (Math.PI * i) / NU; // colatitud
        const cp = Math.cos(ψ),
          sp = Math.sin(ψ);
        for (let j = 0; j <= NV; j++) {
          const φ = (2 * Math.PI * j) / NV;
          const cf = Math.cos(φ),
            sf = Math.sin(φ);
          const k = (i * (NV + 1) + j) * 3;
          const nx = sp * cf,
            ny = cp,
            nz = sp * sf;
          pos[k] = A * nx;
          pos[k + 1] = A * ny;
          pos[k + 2] = A * nz;
          nor[k] = nx;
          nor[k + 1] = ny;
          nor[k + 2] = nz;
          col[k] = c.r;
          col[k + 1] = c.g;
          col[k + 2] = c.b;
        }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const idx = [];
      for (let i = 0; i < NU; i++) {
        for (let j = 0; j < NV; j++) {
          const a = i * (NV + 1) + j;
          const b = a + 1;
          const cc = a + (NV + 1);
          const d = cc + 1;
          idx.push(a, cc, b, b, cc, d);
        }
      }
      geo.setIndex(idx);
      return geo;
    }

    let mesh = null;
    function setShape(which) {
      if (mesh) {
        group.remove(mesh);
        mesh.geometry.dispose();
      }
      const geo = which === 'esfera' ? buildEsfera() : buildToro();
      mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
    }

    setShape(shape);
    setShapeFn = setShape;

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
    setShapeFn?.(shape);
  });

  const totalRaw = $derived(shape === 'esfera' ? totalEsfera() : totalToro());
  const total = $derived(Math.abs(totalRaw) < 1e-9 ? 0 : totalRaw);
  const chi = $derived(shape === 'esfera' ? 2 : 0);
  const twoPiChi = $derived(2 * Math.PI * chi);
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Curvatura total ∮K dA</span>
      <span class="val">{total.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">2πχ</span>
      <span class="val">{twoPiChi.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">Característica de Euler χ ({shape})</span>
      <span class="val">{chi}</span>
    </div>
  </div>

  <div class="controls">
    <span class="presets">
      <button class:active={shape === 'toro'} onclick={() => (shape = 'toro')}>Toro (χ=0)</button>
      <button class:active={shape === 'esfera'} onclick={() => (shape = 'esfera')}>Esfera (χ=2)</button>
    </span>
    <button onclick={() => (spinning = !spinning)}>{spinning ? '⏸' : '▶'} Girar</button>
    <span class="legend">
      <span class="chip" style="background:var(--geo)"></span> K&gt;0
      <span class="chip" style="background:#55525f"></span> K≈0
      <span class="chip" style="background:var(--vec)"></span> K&lt;0
    </span>
  </div>

  <p class="caption">
    El <span style="color:var(--geo)">azul</span> marca curvatura positiva (la mitad de
    <em>fuera</em> del toro, una cúpula), el <span style="color:var(--vec)">naranja</span> la negativa
    (la mitad de <em>dentro</em>, una silla), y el gris los círculos superior e inferior donde
    <strong>K=0</strong>. Suma toda la curvatura del toro: lo positivo de fuera
    <strong>cancela exactamente</strong> lo negativo de dentro y el total es
    <strong>cero</strong>. Eso es <strong>Gauss–Bonnet global</strong>:
    la curvatura total no depende de la forma, solo de la topología —del número de asas—,
    a través de <strong>∮K dA = 2πχ</strong>. El toro (χ=0) da 0; la esfera (χ=2) da
    <strong>4π ≈ 12.57</strong>, la pintes como la pintes.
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
  .presets button.active {
    background: var(--brass);
    color: var(--bg-soft);
  }
  .presets button:hover {
    background: var(--line);
  }
  .legend {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.72rem;
    color: var(--ink-faint);
  }
  .chip {
    display: inline-block;
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 50%;
    vertical-align: middle;
  }
  .caption {
    font-size: 0.9rem;
    color: var(--ink-dim);
    margin: 0.4rem 0.3rem 0.3rem;
    line-height: 1.5;
  }
</style>
