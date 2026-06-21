<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // El mapa de Gauss n: superficie → esfera unidad. A la IZQUIERDA un montículo
  // gaussiano z=f(x,y); a la DERECHA la esfera de Gauss. Un punto P recorre un
  // lazo sobre la superficie; su normal unitaria n(P) marca un punto imagen en la
  // esfera, y la curva imagen traza el barrido. K = dΩ/dA es el factor de
  // ampliación de área de este mapa.
  let rho = $state(0.9); // radio del lazo que recorre P (en el plano xy)
  let spinning = $state(autoMotion());
  let readK = $state(0); // curvatura de Gauss en P (se actualiza en el bucle)

  let container;
  let setLoopFn; // asignada en onMount

  // Parámetros del montículo gaussiano: f = A·exp(-(x²+y²)/s²)
  const A = 1.3;
  const s = 1.1;
  const HALF = 2.0; // semiancho del dominio
  const SEG = 60;
  const NP = 220; // puntos del lazo

  const OX = -2.6; // desplazamiento de la superficie
  const GX = 2.6; // desplazamiento de la esfera de Gauss

  const E = (x, y) => Math.exp(-(x * x + y * y) / (s * s));
  const fval = (x, y) => A * E(x, y);

  // normal unitaria saliente n = normalize(-f_x, -f_y, 1) en coords (x,y,z)
  function normalXYZ(x, y) {
    const e = E(x, y);
    const fx = A * e * (-2 * x) / (s * s);
    const fy = A * e * (-2 * y) / (s * s);
    return new THREE.Vector3(-fx, -fy, 1).normalize();
  }

  // curvatura de Gauss del grafo de Monge
  function gaussK(x, y) {
    const e = E(x, y);
    const fx = A * e * (-2 * x) / (s * s);
    const fy = A * e * (-2 * y) / (s * s);
    const fxx = A * e * (-2 / (s * s) + (4 * x * x) / (s ** 4));
    const fyy = A * e * (-2 / (s * s) + (4 * y * y) / (s ** 4));
    const fxy = A * e * ((4 * x * y) / (s ** 4));
    const den = (1 + fx * fx + fy * fy) ** 2;
    return (fxx * fyy - fxy * fxy) / den;
  }

  // (x,y) de la superficie → mundo, con la altura z hacia +y
  const worldSurf = (x, y) => new THREE.Vector3(OX + x, fval(x, y), y);
  // normal en coords mundo (z→+y)
  const worldNormalDir = (x, y) => {
    const n = normalXYZ(x, y);
    return new THREE.Vector3(n.x, n.z, n.y);
  };
  // punto imagen sobre la esfera de Gauss (centro en GX)
  const worldGauss = (x, y) => {
    const n = normalXYZ(x, y);
    return new THREE.Vector3(GX + n.x, n.z, n.y);
  };

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 4.0, 7.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 16;
    controls.target.set(0, 0.2, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dir = new THREE.DirectionalLight(0xfff0d8, 0.95);
    dir.position.set(4, 7, 5);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x8899ff, 0.3);
    dir2.position.set(-4, -2, -4);
    scene.add(dir2);

    // --- Superficie z = f(x,y) ---
    const surfGeo = new THREE.BufferGeometry();
    {
      const n = SEG + 1;
      const pos = new Float32Array(n * n * 3);
      for (let i = 0; i < n; i++) {
        const x = -HALF + (2 * HALF * i) / SEG;
        for (let j = 0; j < n; j++) {
          const y = -HALF + (2 * HALF * j) / SEG;
          const k = (i * n + j) * 3;
          const p = worldSurf(x, y);
          pos[k] = p.x;
          pos[k + 1] = p.y;
          pos[k + 2] = p.z;
        }
      }
      surfGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const idx = [];
      for (let i = 0; i < SEG; i++) {
        for (let j = 0; j < SEG; j++) {
          const a = i * n + j;
          const b = a + 1;
          const c = a + n;
          const d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      surfGeo.setIndex(idx);
      surfGeo.computeVertexNormals();
    }
    const surf = new THREE.Mesh(
      surfGeo,
      new THREE.MeshPhongMaterial({
        color: 0x6b5a8a,
        shininess: 40,
        specular: 0x445,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
      })
    );
    scene.add(surf);
    scene.add(
      new THREE.Mesh(
        surfGeo,
        new THREE.MeshBasicMaterial({ color: 0x9b8bc0, wireframe: true, transparent: true, opacity: 0.14 })
      )
    );

    // --- Esfera de Gauss (unidad) ---
    const gauss = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.5,
        shininess: 30,
        specular: 0x444466,
        side: THREE.DoubleSide,
      })
    );
    gauss.position.set(GX, 0, 0);
    scene.add(gauss);
    // retícula tenue de la esfera de Gauss
    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.35 });
    const gridG = new THREE.Group();
    gridG.position.set(GX, 0, 0);
    for (let k = 0; k < 12; k++) {
      const lon = (Math.PI * k) / 6;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (Math.PI * i) / 48 - Math.PI / 2;
        pts.push(new THREE.Vector3(Math.cos(a) * Math.cos(lon), Math.sin(a), Math.cos(a) * Math.sin(lon)));
      }
      gridG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
    }
    scene.add(gridG);

    // --- Lazo sobre la superficie y su curva imagen ---
    const loopSurfGeo = new THREE.BufferGeometry();
    loopSurfGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NP + 1) * 3), 3));
    const loopSurf = new THREE.Line(loopSurfGeo, new THREE.LineBasicMaterial({ color: 0xd9b46a }));
    scene.add(loopSurf);

    const loopGaussGeo = new THREE.BufferGeometry();
    loopGaussGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NP + 1) * 3), 3));
    const loopGauss = new THREE.Line(loopGaussGeo, new THREE.LineBasicMaterial({ color: 0xff7a59 }));
    scene.add(loopGauss);

    function setLoop(r) {
      const sp = loopSurfGeo.attributes.position.array;
      const gp = loopGaussGeo.attributes.position.array;
      for (let i = 0; i <= NP; i++) {
        const t = (2 * Math.PI * i) / NP;
        const x = r * Math.cos(t),
          y = r * Math.sin(t);
        const ps = worldSurf(x, y);
        const pg = worldGauss(x, y);
        sp[i * 3] = ps.x;
        sp[i * 3 + 1] = ps.y;
        sp[i * 3 + 2] = ps.z;
        gp[i * 3] = pg.x;
        gp[i * 3 + 1] = pg.y;
        gp[i * 3 + 2] = pg.z;
      }
      loopSurfGeo.attributes.position.needsUpdate = true;
      loopGaussGeo.attributes.position.needsUpdate = true;
    }
    setLoop(rho);
    setLoopFn = setLoop;

    // --- Punto P, su normal, y su imagen en la esfera ---
    const markP = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xece7df })
    );
    scene.add(markP);
    const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.9, 0xece7df, 0.16, 0.09);
    scene.add(arrow);

    const markImg = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff7a59 })
    );
    scene.add(markImg);
    // radio del centro de la esfera de Gauss hasta la imagen
    const radGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const radius = new THREE.Line(radGeo, new THREE.LineBasicMaterial({ color: 0xffd2c4, transparent: true, opacity: 0.7 }));
    scene.add(radius);

    // --- Anillo pequeño alrededor de P y su imagen (sugiere la razón de áreas) ---
    const RN = 40;
    const δ = 0.28;
    const ringSurfGeo = new THREE.BufferGeometry();
    ringSurfGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RN + 1) * 3), 3));
    const ringSurf = new THREE.Line(ringSurfGeo, new THREE.LineBasicMaterial({ color: 0x5fb6d6 }));
    scene.add(ringSurf);
    const ringGaussGeo = new THREE.BufferGeometry();
    ringGaussGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RN + 1) * 3), 3));
    const ringGauss = new THREE.Line(ringGaussGeo, new THREE.LineBasicMaterial({ color: 0x5fb6d6 }));
    scene.add(ringGauss);

    let tt = 0;
    function updateP() {
      const x = rho * Math.cos(tt),
        y = rho * Math.sin(tt);
      const ps = worldSurf(x, y);
      const dir = worldNormalDir(x, y);
      markP.position.copy(ps);
      arrow.position.copy(ps);
      arrow.setDirection(dir);
      const pg = worldGauss(x, y);
      markImg.position.copy(pg);
      radGeo.setFromPoints([new THREE.Vector3(GX, 0, 0), pg]);

      // anillo de radio δ alrededor de (x,y) y su imagen
      const rs = ringSurfGeo.attributes.position.array;
      const rg = ringGaussGeo.attributes.position.array;
      for (let i = 0; i <= RN; i++) {
        const a = (2 * Math.PI * i) / RN;
        const xx = x + δ * Math.cos(a);
        const yy = y + δ * Math.sin(a);
        const qs = worldSurf(xx, yy);
        const qg = worldGauss(xx, yy);
        rs[i * 3] = qs.x;
        rs[i * 3 + 1] = qs.y;
        rs[i * 3 + 2] = qs.z;
        rg[i * 3] = qg.x;
        rg[i * 3 + 1] = qg.y;
        rg[i * 3 + 2] = qg.z;
      }
      ringSurfGeo.attributes.position.needsUpdate = true;
      ringGaussGeo.attributes.position.needsUpdate = true;

      readK = gaussK(x, y);
    }

    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (spinning) {
        tt += 0.012;
        if (tt > 2 * Math.PI) tt -= 2 * Math.PI;
      }
      updateP();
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
    setLoopFn?.(rho);
  });
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Radio del lazo</span>
      <span class="val">{rho.toFixed(2)}</span>
    </div>
    <div class="metric hl">
      <span class="label">K en P = dΩ/dA</span>
      <span class="val">{readK.toFixed(2)}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (spinning = !spinning)}>{spinning ? '⏸' : '▶'} Recorrer P</button>
    <label>
      Radio del lazo
      <input type="range" min="0.2" max="1.8" step="0.05" bind:value={rho} />
    </label>
  </div>

  <p class="caption">
    A la izquierda, un montículo; a la derecha, la <strong>esfera de Gauss</strong>. A cada punto
    <span style="color:var(--ink)">P</span> le asignamos su <span style="color:var(--ink)">normal
    unitaria</span> y la trasladamos al centro de la esfera: su punta marca la
    <span style="color:var(--vec)">imagen n(P)</span>. Al recorrer P el
    <span style="color:var(--brass)">lazo dorado</span>, la normal barre la
    <span style="color:var(--vec)">curva imagen naranja</span>. El
    <span style="color:var(--geo)">anillo azul</span> alrededor de P y su imagen muestran la idea:
    <strong>K = dΩ/dA</strong> es el factor de ampliación de área del mapa. Donde la superficie es muy
    curva, la normal se mueve mucho (imagen grande, <strong>K</strong> grande); donde es casi plana,
    la imagen se encoge hacia un punto y <strong>K → 0</strong>.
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
