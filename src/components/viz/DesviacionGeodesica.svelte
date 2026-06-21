<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let mode = $state('esfera'); // 'esfera' | 'plano' | 'silla'
  let playing = $state(autoMotion());
  let u = $state(0); // progreso normalizado del recorrido [0,1]
  const speed = 0.0011;

  let container;
  let rebuildFn; // asignada en onMount; la usa el $effect de abajo

  // --- Parámetros geométricos de cada modo ---
  const Rs = 1.5; // radio de la esfera
  const dphi = 0.36; // separación angular inicial entre meridianos (rad)
  const sEsfMax = (Math.PI / 2) * 0.98; // del ecuador casi al polo
  const planeFwd = 2.8; // longitud recorrida en el plano
  const planeSep = 0.55; // separación constante en el plano
  const saddleSmax = 1.4; // parámetro de la silla
  const saddleX0 = -0.95;
  const saddleXspan = 1.9;
  const saddleSep = 0.5; // separación inicial en la silla
  const saddleA = 0.5; // coeficiente de la silla z = a(x²−y²)

  // Distancia recorrida real s en función del progreso u
  function sActualOf(m, uu) {
    if (m === 'esfera') return uu * sEsfMax;
    if (m === 'plano') return uu * planeFwd;
    return uu * saddleSmax;
  }

  // Separación relativa ξ(s)/ξ₀ según la ecuación de Jacobi
  function ratioOf(m, s) {
    if (m === 'esfera') return Math.cos(s);
    if (m === 'plano') return 1;
    return Math.cosh(s);
  }

  // Posición 3D de una geodésica (sign = ±1 distingue las dos)
  function pointAt(m, uu, sign) {
    if (m === 'esfera') {
      const s = uu * sEsfMax; // s = latitud sobre la esfera unidad
      const phi = (sign * dphi) / 2;
      return new THREE.Vector3(
        Rs * Math.cos(s) * Math.cos(phi),
        Rs * Math.sin(s),
        Rs * Math.cos(s) * Math.sin(phi)
      );
    }
    if (m === 'plano') {
      const x = -planeFwd / 2 + uu * planeFwd;
      return new THREE.Vector3(x, 0, (sign * planeSep) / 2);
    }
    // silla: z = a(x²−y²); altura a lo largo de Y
    const s = uu * saddleSmax;
    const xf = saddleX0 + saddleXspan * uu;
    const zf = (sign * saddleSep) / 2 * Math.cosh(s);
    const y = saddleA * (xf * xf - zf * zf);
    return new THREE.Vector3(xf, y, zf);
  }

  // Orienta un cilindro unitario (eje Y) entre dos puntos
  function orientSegment(mesh, a, b) {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mesh.position.copy(mid);
    const dir = b.clone().sub(a);
    const len = Math.max(dir.length(), 1e-4);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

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
    controls.maxDistance = 9;
    controls.target.set(0, 0.3, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.1);
    dir.position.set(5, 6, 4);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x88aaff, 0.4);
    dir2.position.set(-4, -3, -5);
    scene.add(dir2);

    // --- Materiales reutilizados ---
    const surfMat = new THREE.MeshPhongMaterial({
      color: 0x2a2740,
      transparent: true,
      opacity: 0.85,
      shininess: 30,
      specular: 0x444466,
      side: THREE.DoubleSide,
    });
    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.5 });
    const geoMat = new THREE.MeshBasicMaterial({ color: 0x5fb6d6 });
    const vecMat = new THREE.MeshBasicMaterial({ color: 0xff7a59 });

    // --- Grupo de la superficie (se reconstruye al cambiar de modo) ---
    const surfGroup = new THREE.Group();
    scene.add(surfGroup);

    function clearGroup(g) {
      while (g.children.length) {
        const c = g.children.pop();
        c.geometry?.dispose();
      }
    }

    function buildSphereSurface() {
      const sph = new THREE.Mesh(new THREE.SphereGeometry(Rs, 64, 48), surfMat);
      surfGroup.add(sph);
      for (let k = 1; k < 6; k++) {
        const lat = (Math.PI * k) / 6 - Math.PI / 2;
        const r = Rs * Math.cos(lat);
        const yy = Rs * Math.sin(lat);
        const pts = [];
        for (let i = 0; i <= 64; i++) {
          const a = (2 * Math.PI * i) / 64;
          pts.push(new THREE.Vector3(r * Math.cos(a), yy, r * Math.sin(a)));
        }
        surfGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
      }
      for (let k = 0; k < 8; k++) {
        const lon = (Math.PI * k) / 4;
        const pts = [];
        for (let i = 0; i <= 48; i++) {
          const a = (Math.PI * i) / 48 - Math.PI / 2;
          pts.push(
            new THREE.Vector3(Rs * Math.cos(a) * Math.cos(lon), Rs * Math.sin(a), Rs * Math.cos(a) * Math.sin(lon))
          );
        }
        surfGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
      }
    }

    // Parche desplazado en altura Y según height(x,z)
    function buildPatch(width, depth, height) {
      const geom = new THREE.PlaneGeometry(width, depth, 48, 48);
      geom.rotateX(-Math.PI / 2); // pasa al plano XZ (y = 0)
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, height(pos.getX(i), pos.getZ(i)));
      }
      geom.computeVertexNormals();
      surfGroup.add(new THREE.Mesh(geom, surfMat));
      // retícula encima
      const wg = new THREE.PlaneGeometry(width, depth, 14, 14);
      wg.rotateX(-Math.PI / 2);
      const wp = wg.attributes.position;
      for (let i = 0; i < wp.count; i++) wp.setY(i, height(wp.getX(i), wp.getZ(i)) + 0.002);
      surfGroup.add(new THREE.LineSegments(new THREE.WireframeGeometry(wg), gridMat));
    }

    // --- Geodésicas (tubos), puntos móviles y segmento de separación ---
    const geoGroup = new THREE.Group();
    scene.add(geoGroup);

    function buildGeodesics(m) {
      clearGroup(geoGroup);
      for (const sign of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 90; i++) pts.push(pointAt(m, i / 90, sign));
        const curve = new THREE.CatmullRomCurve3(pts);
        geoGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.02, 8, false), geoMat));
      }
    }

    const dotA = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), vecMat);
    const dotB = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), vecMat);
    scene.add(dotA, dotB);

    const sep = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 12), vecMat);
    scene.add(sep);

    // marcas del punto de partida (fantasmas de la separación inicial)
    const startMat = new THREE.MeshBasicMaterial({ color: 0xffd2c4, transparent: true, opacity: 0.55 });
    const startA = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), startMat);
    const startB = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), startMat);
    scene.add(startA, startB);

    function rebuild(m) {
      clearGroup(surfGroup);
      if (m === 'esfera') buildSphereSurface();
      else if (m === 'plano') buildPatch(planeFwd + 0.6, planeSep + 1.2, () => 0);
      else buildPatch(2.4, 1.8, (x, z) => saddleA * (x * x - z * z));
      buildGeodesics(m);
      startA.position.copy(pointAt(m, 0, -1));
      startB.position.copy(pointAt(m, 0, 1));
    }

    rebuild(mode);
    rebuildFn = rebuild;

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (playing) {
        u += speed;
        if (u > 1) u = 0;
      }
      const a = pointAt(mode, u, -1);
      const b = pointAt(mode, u, 1);
      dotA.position.copy(a);
      dotB.position.copy(b);
      orientSegment(sep, a, b);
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

  // Reconstruir la escena al cambiar de modo (tras el montaje)
  $effect(() => {
    mode;
    u = 0;
    rebuildFn?.(mode);
  });

  // --- Lecturas ---
  let curvK = $derived(mode === 'esfera' ? '+1' : mode === 'plano' ? '0' : '−1');
  let sNow = $derived(sActualOf(mode, u));
  let ratioNow = $derived(ratioOf(mode, sNow));
  let etiqueta = $derived(mode === 'esfera' ? 'convergen' : mode === 'plano' ? 'paralelas' : 'divergen');

  // --- Mini-plot SVG de ξ(s)/ξ₀ ---
  const PW = 300, PH = 110, PAD = 16;
  const innerW = PW - 2 * PAD;
  const innerH = PH - 2 * PAD;
  const yMaxRatio = 2.25;
  function px(uu) { return PAD + uu * innerW; }
  function py(r) { return PAD + (1 - r / yMaxRatio) * innerH; }
  function genPoints(fn) {
    const out = [];
    for (let i = 0; i <= 40; i++) {
      const uu = i / 40;
      out.push(`${px(uu).toFixed(1)},${py(fn(uu)).toFixed(1)}`);
    }
    return out.join(' ');
  }
  const pathCos = genPoints((uu) => Math.cos(uu * sEsfMax));
  const pathConst = genPoints(() => 1);
  const pathCosh = genPoints((uu) => Math.cosh(uu * saddleSmax));
  let markX = $derived(px(u));
  let markY = $derived(py(Math.min(ratioNow, yMaxRatio)));
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Curvatura K</span>
      <span class="val">{curvK}</span>
    </div>
    <div class="metric">
      <span class="label">Separación ξ(s)/ξ₀</span>
      <span class="val">{ratioNow.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">Geodésicas vecinas</span>
      <span class="val">{etiqueta}</span>
    </div>
  </div>

  <div class="plotwrap">
    <svg viewBox={`0 0 ${PW} ${PH}`} class="plot" role="img" aria-label="Separación ξ(s) en función del progreso">
      <line x1={PAD} y1={py(0)} x2={PW - PAD} y2={py(0)} stroke="var(--line)" stroke-width="1" />
      <line x1={PAD} y1={PAD} x2={PAD} y2={PH - PAD} stroke="var(--line)" stroke-width="1" />
      <line x1={PAD} y1={py(1)} x2={PW - PAD} y2={py(1)} stroke="var(--line)" stroke-width="0.7" stroke-dasharray="3 3" />
      <polyline points={pathCosh} fill="none" stroke="var(--vec)" stroke-width={mode === 'silla' ? 2.4 : 1.2} opacity={mode === 'silla' ? 1 : 0.4} />
      <polyline points={pathConst} fill="none" stroke="var(--ink-dim)" stroke-width={mode === 'plano' ? 2.4 : 1.2} opacity={mode === 'plano' ? 1 : 0.4} />
      <polyline points={pathCos} fill="none" stroke="var(--geo)" stroke-width={mode === 'esfera' ? 2.4 : 1.2} opacity={mode === 'esfera' ? 1 : 0.4} />
      <line x1={markX} y1={PAD} x2={markX} y2={PH - PAD} stroke="var(--brass)" stroke-width="0.8" opacity="0.6" />
      <circle cx={markX} cy={markY} r="3.5" fill="var(--brass-soft)" />
      <text x={px(0)} y={PH - 3} fill="var(--ink-faint)" font-size="8">s = 0</text>
      <text x={PW - PAD - 22} y={PH - 3} fill="var(--ink-faint)" font-size="8">recorrido →</text>
    </svg>
  </div>

  <div class="controls">
    <div class="modes">
      <button class:active={mode === 'esfera'} onclick={() => (mode = 'esfera')}>Esfera · K=+1</button>
      <button class:active={mode === 'plano'} onclick={() => (mode = 'plano')}>Plano · K=0</button>
      <button class:active={mode === 'silla'} onclick={() => (mode = 'silla')}>Silla · K=−1</button>
    </div>
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Reproducir'}</button>
    <button onclick={() => (u = 0)}>↺ Reiniciar</button>
    <label>
      Recorrido s
      <input type="range" min="0" max="1" step="0.001" bind:value={u} oninput={() => (playing = false)} />
    </label>
  </div>

  <p class="caption">
    Dos geodésicas <span style="color:var(--geo)">vecinas</span> arrancan <strong>paralelas</strong>;
    el segmento <span style="color:var(--vec)">naranja</span> mide su separación ξ(s). La curvatura
    actúa como una <strong>fuerza</strong> que las acerca o las separa, según la
    <em>ecuación de Jacobi</em>
    <span class="inline-eq">d²ξ/ds² = −K·ξ</span>: en la esfera (K&gt;0) <strong>convergen</strong> hacia
    el polo (ξ=ξ₀·cos s), en el plano (K=0) siguen <strong>paralelas</strong>, y en la silla (K&lt;0)
    <strong>divergen</strong> (ξ≈ξ₀·cosh s). En relatividad general esta misma ecuación es la
    <strong>desviación de las mareas gravitatorias</strong> de Einstein: la curvatura del espaciotiempo
    estira y comprime trayectorias en caída libre. Arrastra para rotar.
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
  .plotwrap {
    margin: 0.6rem 0.2rem 0.2rem;
    background: var(--panel);
    border-radius: 8px;
    padding: 0.3rem 0.5rem;
  }
  .plot {
    width: 100%;
    height: auto;
    display: block;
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
  .modes {
    display: flex;
    gap: 0.4rem;
    flex-wrap: wrap;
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
  .modes button.active {
    background: var(--brass);
    color: var(--bg-soft);
    font-weight: 700;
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
  .inline-eq {
    font-family: var(--font-mono, monospace);
    color: var(--brass-soft);
    white-space: nowrap;
  }
</style>
