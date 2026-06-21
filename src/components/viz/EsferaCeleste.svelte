<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let beta = $state(0); // velocidad del boost, en unidades de c
  let playing = $state(autoMotion());

  let container;
  let updateStarsFn; // asignada en onMount; la usa el $effect de abajo

  const R = 1.5; // radio de la esfera celeste
  const N = 400; // número de estrellas
  const CONS = [40, 95, 150, 205, 260, 315]; // índices de una "constelación" marcada

  // Direcciones ORIGINALES de las estrellas (Fibonacci sobre la esfera; determinista).
  // El eje del boost es +y, así que cosθ = dir.y.
  const dirs = [];
  {
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2; // de +1 (polo de avance) a -1
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = golden * i;
      dirs.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
  }

  // Aberración relativista: cos θ' = (cos θ + β)/(1 + β·cos θ). El acimut no cambia.
  function aberrate(dir, b, out) {
    const c = dir.y; // cosθ
    const cp = (c + b) / (1 + b * c); // cosθ'
    const sp = Math.sqrt(Math.max(0, 1 - cp * cp)); // sinθ'
    const ph = Math.hypot(dir.x, dir.z); // sinθ
    const ux = ph > 1e-9 ? dir.x / ph : 0;
    const uz = ph > 1e-9 ? dir.z / ph : 0;
    out.set(ux * sp * R, cp * R, uz * sp * R);
    return out;
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.0, 1.6, 4.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 9;
    controls.autoRotateSpeed = 0.5;

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));

    // --- Esfera celeste (tenue, da sensación de profundidad) ---
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(R * 0.995, 48, 32),
      new THREE.MeshBasicMaterial({
        color: 0x1c1a2e,
        transparent: true,
        opacity: 0.45,
        side: THREE.BackSide,
      })
    );
    scene.add(sphere);

    // --- Retícula de paralelos respecto al eje del boost (+y) ---
    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.35 });
    const grid = new THREE.Group();
    for (let k = 1; k < 6; k++) {
      const lat = (Math.PI * k) / 6 - Math.PI / 2;
      const rr = R * Math.cos(lat);
      const yy = R * Math.sin(lat);
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = (2 * Math.PI * i) / 64;
        pts.push(new THREE.Vector3(rr * Math.cos(a), yy, rr * Math.sin(a)));
      }
      grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
    }
    scene.add(grid);

    // --- Textura redonda para las estrellas ---
    function makeStarTexture() {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    }
    const starTex = makeStarTexture();

    // --- Estrellas (THREE.Points) ---
    const positions = new Float32Array(N * 3);
    const colors = new Float32Array(N * 3);
    // color por θ original: avance (θ=0) naranja --vec, opuesto (θ=π) azul --geo
    const cVec = new THREE.Color(0xff7a59);
    const cGeo = new THREE.Color(0x5fb6d6);
    const tmp = new THREE.Vector3();
    const col = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const theta = Math.acos(THREE.MathUtils.clamp(dirs[i].y, -1, 1));
      col.copy(cVec).lerp(cGeo, theta / Math.PI);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.09,
        map: starTex,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    );
    scene.add(stars);

    // --- Constelación marcada (puntos grandes en latón) para seguir el flujo ---
    const cPos = new Float32Array(CONS.length * 3);
    const cGeoBuf = new THREE.BufferGeometry();
    cGeoBuf.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
    const constel = new THREE.Points(
      cGeoBuf,
      new THREE.PointsMaterial({
        size: 0.2,
        map: starTex,
        color: 0xe9c46a,
        transparent: true,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    scene.add(constel);

    // --- Flecha del eje del boost (dirección de movimiento, +y) ---
    const boost = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 0),
      R * 1.5,
      0xff7a59,
      0.22,
      0.13
    );
    scene.add(boost);

    // --- Actualización por β ---
    function updateStars(b) {
      const p = starGeo.attributes.position.array;
      for (let i = 0; i < N; i++) {
        aberrate(dirs[i], b, tmp);
        p[i * 3] = tmp.x;
        p[i * 3 + 1] = tmp.y;
        p[i * 3 + 2] = tmp.z;
      }
      starGeo.attributes.position.needsUpdate = true;

      const cp = cGeoBuf.attributes.position.array;
      for (let j = 0; j < CONS.length; j++) {
        aberrate(dirs[CONS[j]], b, tmp);
        cp[j * 3] = tmp.x;
        cp[j * 3 + 1] = tmp.y;
        cp[j * 3 + 2] = tmp.z;
      }
      cGeoBuf.attributes.position.needsUpdate = true;
    }
    updateStars(beta);
    updateStarsFn = updateStars;

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      controls.autoRotate = playing;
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
      starTex.dispose();
      starGeo.dispose();
      cGeoBuf.dispose();
      sphere.geometry.dispose();
      sphere.material.dispose();
      stars.material.dispose();
      constel.material.dispose();
      grid.children.forEach((l) => l.geometry.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  // Recolocar las estrellas cuando cambie β (tras el montaje de la escena)
  $effect(() => {
    beta;
    updateStarsFn?.(beta);
  });

  // Lecturas
  let gamma = $derived(1 / Math.sqrt(Math.max(1e-6, 1 - beta * beta)));
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Velocidad β</span>
      <span class="val">{beta.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">Factor γ</span>
      <span class="val">{gamma.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">Aberración</span>
      <span class="val">agolpamiento hacia delante →</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Girar'}</button>
    <button onclick={() => (beta = 0)}>↺ β = 0</button>
    <label>
      Velocidad β
      <input type="range" min="0" max="0.95" step="0.01" bind:value={beta} />
    </label>
  </div>

  <p class="caption">
    La esfera celeste es la <strong>esfera de Riemann</strong>. Un boost de Lorentz a lo largo de la
    <span style="color:var(--vec)">dirección de avance</span> actúa sobre ella como una
    <strong>transformación de Möbius</strong>: las estrellas se <strong>agolpan</strong> hacia delante
    (φ acimut intacto, sólo cambia el ángulo polar). Es la <em>aberración de la luz</em>. Así como
    SU(2) recubre las rotaciones, <strong>SL(2,ℂ)</strong> recubre el grupo de Lorentz —la conexión de
    Penrose, a quien Needham dedica el libro. La <span style="color:var(--vec)">constelación</span>
    <span style="color:#e9c46a">en latón</span> ayuda a seguir el movimiento. Arrastra para girar.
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
  .metric.hl .val {
    font-size: 1rem;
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
