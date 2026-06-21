<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let b = $state(0.9); // parámetro de impacto
  let devDeg = $state(0); // ángulo de desviación (lectura)

  let container;
  let rebuildFn; // asignada en onMount; la usa el $effect de abajo

  // --- Geometría de Flamm (rebanada espacial de Schwarzschild) ---
  const rs = 0.6; // radio de Schwarzschild
  const rMax = 4.0;
  const x0 = -3.5; // arranque lejano
  const H = 0.03; // paso del integrador
  const STEPS = 480;

  // perfil del embudo Z(r) = 2·√(rs·(r−rs)),  r ≥ rs
  function Zr(r) {
    const rr = Math.max(r, rs);
    return 2 * Math.sqrt(rs * (rr - rs));
  }
  function dZr(r) {
    const rr = Math.max(r, rs + 1e-4);
    return rs / Math.sqrt(rs * (rr - rs));
  }
  // normal unitaria de la superficie y = Z(r), r = hypot(x,z)
  function normalAt(x, z) {
    const r = Math.max(Math.hypot(x, z), 1e-4);
    const zp = dZr(r);
    const n = new THREE.Vector3((-zp * x) / r, 1, (-zp * z) / r);
    return n.normalize();
  }
  function surfPoint(x, z) {
    let r = Math.hypot(x, z);
    if (r < rs) {
      const s = rs / Math.max(r, 1e-6);
      x *= s;
      z *= s;
      r = rs;
    }
    return new THREE.Vector3(x, Zr(r), z);
  }

  // Integrador de geodésica discreta: "avanza y proyecta a la superficie"
  function integrate(impact) {
    const pts = [];
    let P = surfPoint(x0, impact);
    // dirección inicial (+x) tangencializada
    let N = normalAt(P.x, P.z);
    let V = new THREE.Vector3(1, 0, 0);
    V.sub(N.clone().multiplyScalar(V.dot(N))).normalize();
    pts.push(P.clone());

    const V0 = V.clone();
    for (let i = 0; i < STEPS; i++) {
      const Pm = P.clone().add(V.clone().multiplyScalar(H));
      const Pnew = surfPoint(Pm.x, Pm.z);
      const Nn = normalAt(Pnew.x, Pnew.z);
      // nueva velocidad = proyección tangente del desplazamiento real
      const d = Pnew.clone().sub(P);
      d.sub(Nn.clone().multiplyScalar(d.dot(Nn)));
      if (d.length() < 1e-6) break;
      V = d.normalize();
      P = Pnew;
      pts.push(P.clone());
      if (Math.hypot(P.x, P.z) > rMax * 1.15) break;
    }

    // ángulo de desviación: dirección horizontal inicial vs final
    const di = new THREE.Vector2(V0.x, V0.z).normalize();
    const df = new THREE.Vector2(V.x, V.z).normalize();
    const dot = THREE.MathUtils.clamp(di.dot(df), -1, 1);
    const ang = (Math.acos(dot) * 180) / Math.PI;
    return { pts, ang };
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(4.2, 4.6, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 14;
    controls.target.set(0, 1.2, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.1);
    dir.position.set(5, 8, 4);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x88aaff, 0.4);
    dir2.position.set(-4, 3, -5);
    scene.add(dir2);

    // --- Malla del embudo de Flamm (rejilla r × θ) ---
    const nR = 60;
    const nT = 80;
    const verts = [];
    const idx = [];
    for (let i = 0; i <= nR; i++) {
      const r = rs + (rMax - rs) * (i / nR);
      for (let j = 0; j <= nT; j++) {
        const a = (2 * Math.PI * j) / nT;
        verts.push(r * Math.cos(a), Zr(r), r * Math.sin(a));
      }
    }
    const stride = nT + 1;
    for (let i = 0; i < nR; i++) {
      for (let j = 0; j < nT; j++) {
        const p0 = i * stride + j;
        const p1 = p0 + 1;
        const p2 = p0 + stride;
        const p3 = p2 + 1;
        idx.push(p0, p2, p1, p1, p2, p3);
      }
    }
    const funnelGeom = new THREE.BufferGeometry();
    funnelGeom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    funnelGeom.setIndex(idx);
    funnelGeom.computeVertexNormals();
    const funnel = new THREE.Mesh(
      funnelGeom,
      new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.85,
        shininess: 30,
        specular: 0x444466,
        side: THREE.DoubleSide,
      })
    );
    scene.add(funnel);
    // wireframe tenue
    scene.add(
      new THREE.LineSegments(
        new THREE.WireframeGeometry(funnelGeom),
        new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.28 })
      )
    );

    // --- La masa central ---
    const mass = new THREE.Mesh(
      new THREE.SphereGeometry(rs * 0.92, 32, 24),
      new THREE.MeshPhongMaterial({ color: 0x12101e, emissive: 0x1a1626, shininess: 60 })
    );
    mass.position.set(0, Zr(rs) - 0.1, 0);
    scene.add(mass);

    // --- Geodésica (polilínea dorada) y recta de referencia ---
    const geoGroup = new THREE.Group();
    scene.add(geoGroup);
    const geoMat = new THREE.MeshBasicMaterial({ color: 0xe0a93f }); // dorado
    const refMat = new THREE.LineDashedMaterial({
      color: 0x9a96b6,
      dashSize: 0.12,
      gapSize: 0.08,
      transparent: true,
      opacity: 0.7,
    });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), new THREE.MeshBasicMaterial({ color: 0xe0a93f }));
    scene.add(dot);

    function clearGroup(g) {
      while (g.children.length) {
        const c = g.children.pop();
        c.geometry?.dispose();
      }
    }

    let pathPts = [];
    function rebuild(impact) {
      clearGroup(geoGroup);
      const { pts, ang } = integrate(impact);
      pathPts = pts;
      devDeg = Math.round(ang);
      if (pts.length > 1) {
        const curve = new THREE.CatmullRomCurve3(pts);
        geoGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 2, 0.03, 8, false), geoMat));
      }
      // recta de referencia (sin gravedad): horizontal, y=0, z=impact
      const refPts = [new THREE.Vector3(x0, 0, impact), new THREE.Vector3(rMax * 1.05, 0, impact)];
      const refLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(refPts), refMat);
      refLine.computeLineDistances();
      geoGroup.add(refLine);
    }

    rebuild(b);
    rebuildFn = rebuild;

    // --- Bucle de animación: punto que recorre la geodésica ---
    let raf;
    let phase = 0;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (autoMotion() && pathPts.length > 1) {
        phase += 1.2;
        if (phase >= pathPts.length) phase = 0;
        dot.position.copy(pathPts[Math.floor(phase)]);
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

  // Recalcular la geodésica al cambiar el parámetro de impacto (tras el montaje)
  $effect(() => {
    b;
    rebuildFn?.(b);
  });
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Parámetro de impacto b</span>
      <span class="val">{b.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">Radio de Schwarzschild</span>
      <span class="val">{rs.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">Desviación de la luz</span>
      <span class="val">{devDeg}°</span>
    </div>
  </div>

  <div class="controls">
    <label>
      Parámetro de impacto b
      <input type="range" min="0.45" max="2.6" step="0.01" bind:value={b} />
    </label>
  </div>

  <p class="caption">
    El <strong>embudo de Flamm</strong> es la rebanada <em>espacial</em> de la geometría de
    Schwarzschild: la curvatura que una masa imprime al espacio. Un rayo de luz sigue una
    <strong>geodésica</strong> <span style="color:#e0a93f">dorada</span> —lo más recto posible sobre la
    superficie— y, al pasar cerca de la masa, <strong>se curva hacia ella</strong>; compárala con la
    <span style="color:var(--ink-dim)">recta</span> que seguiría en un espacio plano. Cuanto menor el
    parámetro de impacto b, mayor la desviación. Esto es el <strong>principio de equivalencia</strong>:
    la caída libre <em>es</em> moverse por geodésicas, y la gravedad no es una fuerza sino
    <strong>curvatura del espaciotiempo</strong> (el embudo solo muestra la parte espacial; el efecto
    pleno incluye el tiempo). Las <strong>mareas gravitatorias</strong> son la desviación geodésica de
    rayos vecinos. La <strong>ecuación de campo de Einstein</strong>, en forma geométrica
    <span class="inline-eq">G = 8πT</span>, dice que la materia y la energía determinan la curvatura
    (de Ricci) del espaciotiempo. Arrastra para rotar.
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
    width: 200px;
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
