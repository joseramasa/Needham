<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  let tau = $state(1); // torsión: 0 = cilindro (trivial), 1 = Möbius (no trivial)
  let traveling = $state(autoMotion()); // recorrido de la sección
  let t = $state(0); // progreso del recorrido [0,1] → u = 2π·t

  let container;
  let rebuildFn; // asignada en onMount; la usa el $effect de abajo

  // --- Geometría de la base y la fibra ---
  const R = 1.3; // radio del círculo base (plano xz)
  const halfW = 0.5; // semianchura de la fibra
  const N = 120; // segmentos a lo largo de la base (u)
  const M = 8; // segmentos a lo ancho de la fibra (v)

  // dirección de la fibra d(u): gira τ·π en una vuelta completa
  //   d(u) = cos(τu/2)·arriba + sin(τu/2)·r̂
  function fiberDir(u, tr) {
    const a = (tr * u) / 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    return new THREE.Vector3(sa * Math.cos(u), ca, sa * Math.sin(u)); // ya es unitario
  }
  // punto de la tira S(u,v) = C(u) + halfW·v·d(u)
  function stripPoint(u, v, tr) {
    const d = fiberDir(u, tr);
    return new THREE.Vector3(
      R * Math.cos(u) + halfW * v * d.x,
      halfW * v * d.y,
      R * Math.sin(u) + halfW * v * d.z
    );
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(2.6, 2.4, 3.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2.5;
    controls.maxDistance = 9;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dir.position.set(4, 6, 5);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x8899ff, 0.35);
    dir2.position.set(-4, -3, -3);
    scene.add(dir2);

    // --- Tira (BufferGeometry paramétrica) ---
    const stripGeo = new THREE.BufferGeometry();
    const vertCount = (N + 1) * (M + 1);
    const positions = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const a = i * (M + 1) + j;
        const b = (i + 1) * (M + 1) + j;
        const c = (i + 1) * (M + 1) + (j + 1);
        const d = i * (M + 1) + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    stripGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    stripGeo.setIndex(indices);

    const stripMat = new THREE.MeshPhongMaterial({
      color: 0x5fb6d6,
      transparent: true,
      opacity: 0.42,
      shininess: 35,
      specular: 0x335566,
      side: THREE.DoubleSide,
    });
    const stripMesh = new THREE.Mesh(stripGeo, stripMat);
    scene.add(stripMesh);

    const stripWire = new THREE.Mesh(
      stripGeo,
      new THREE.MeshBasicMaterial({
        color: 0xbfe6f0,
        wireframe: true,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
      })
    );
    scene.add(stripWire);

    // --- Bordes de la tira (v = +1 y v = -1) ---
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xd9b46a, transparent: true, opacity: 0.95 });
    const edgeTopGeo = new THREE.BufferGeometry();
    const edgeBotGeo = new THREE.BufferGeometry();
    edgeTopGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 3), 3));
    edgeBotGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 3), 3));
    scene.add(new THREE.Line(edgeTopGeo, edgeMat));
    scene.add(new THREE.Line(edgeBotGeo, edgeMat));

    // --- Círculo base (curva guía, brass tenue) ---
    const basePts = [];
    for (let i = 0; i <= N; i++) {
      const u = (2 * Math.PI * i) / N;
      basePts.push(new THREE.Vector3(R * Math.cos(u), 0, R * Math.sin(u)));
    }
    const baseLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(basePts),
      new THREE.LineBasicMaterial({ color: 0x9c8048, transparent: true, opacity: 0.6 })
    );
    scene.add(baseLine);

    // --- Sección: flecha que recorre + fantasma de la flecha inicial ---
    const ARROW = 0.7;
    const ghostPos = stripPoint(0, 0, tau).clone(); // base en C(0) = (R,0,0)
    const ghost = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), ghostPos, ARROW, 0xffd2c4, 0.2, 0.12);
    ghost.line.material.transparent = true;
    ghost.line.material.opacity = 0.55;
    ghost.cone.material.transparent = true;
    ghost.cone.material.opacity = 0.55;
    scene.add(ghost);

    const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), ghostPos.clone(), ARROW, 0xff7a59, 0.22, 0.13);
    scene.add(arrow);

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff7a59 })
    );
    scene.add(dot);

    // --- Reconstrucción de la malla y bordes al cambiar τ ---
    function rebuildStrip(tr) {
      const p = stripGeo.attributes.position.array;
      for (let i = 0; i <= N; i++) {
        const u = (2 * Math.PI * i) / N;
        const d = fiberDir(u, tr);
        const cx = R * Math.cos(u);
        const cz = R * Math.sin(u);
        for (let j = 0; j <= M; j++) {
          const v = -1 + (2 * j) / M;
          const idx = (i * (M + 1) + j) * 3;
          p[idx] = cx + halfW * v * d.x;
          p[idx + 1] = halfW * v * d.y;
          p[idx + 2] = cz + halfW * v * d.z;
        }
      }
      stripGeo.attributes.position.needsUpdate = true;
      stripGeo.computeVertexNormals();

      const et = edgeTopGeo.attributes.position.array;
      const eb = edgeBotGeo.attributes.position.array;
      for (let i = 0; i <= N; i++) {
        const top = stripPoint((2 * Math.PI * i) / N, 1, tr);
        const bot = stripPoint((2 * Math.PI * i) / N, -1, tr);
        et[i * 3] = top.x;
        et[i * 3 + 1] = top.y;
        et[i * 3 + 2] = top.z;
        eb[i * 3] = bot.x;
        eb[i * 3 + 1] = bot.y;
        eb[i * 3 + 2] = bot.z;
      }
      edgeTopGeo.attributes.position.needsUpdate = true;
      edgeBotGeo.attributes.position.needsUpdate = true;
    }

    rebuildStrip(tau);
    rebuildFn = rebuildStrip;

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (traveling) {
        t += 0.0028;
        if (t > 1) t = 0;
      }
      const u = 2 * Math.PI * t;
      const pos = stripPoint(u, 0, tau); // centro de la fibra
      const d = fiberDir(u, tau);
      arrow.position.copy(pos);
      arrow.setDirection(d);
      dot.position.copy(pos);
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

  // Reconstruir la tira cuando cambie τ (tras el montaje de la escena)
  $effect(() => {
    tau;
    rebuildFn?.(tau);
  });

  // --- Lecturas derivadas ---
  const trivial = $derived(tau < 0.02);
  const mobius = $derived(tau > 0.98);
  const tipo = $derived(trivial ? 'Trivial (cilindro)' : mobius ? 'No trivial (Möbius)' : 'Retorcido (τ intermedia)');
  const seccion = $derived(trivial ? 'Sí' : mobius ? 'No' : '…');
  const giro = $derived(Math.round(tau * 180)); // giro de la fibra tras una vuelta
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Torsión τ</span>
      <span class="val">{tau.toFixed(2)}</span>
    </div>
    <div class="metric">
      <span class="label">Fibrado · giro {giro}°</span>
      <span class="val" style="font-size:1.05rem">{tipo}</span>
    </div>
    <div class="metric hl">
      <span class="label">¿Sección global no nula?</span>
      <span class="val">{seccion}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (tau = 0)}>Cilindro (τ=0)</button>
    <button onclick={() => (tau = 1)}>Möbius (τ=1)</button>
    <button onclick={() => (traveling = !traveling)}>{traveling ? '⏸ Pausa' : '▶ Recorrer'}</button>
    <label>
      Torsión τ
      <input type="range" min="0" max="1" step="0.01" bind:value={tau} />
    </label>
    <span class="legend">
      <span class="sw" style="background:#ff7a59"></span> sección ·
      <span class="sw" style="background:#ffd2c4; margin-left:.5rem"></span> inicio ·
      <span class="sw" style="background:#d9b46a; margin-left:.5rem"></span> borde
    </span>
  </div>

  <p class="caption">
    Un <strong>fibrado</strong> pega una <span style="color:var(--vec)">fibra</span> sobre cada punto de
    la <span style="color:var(--brass)">base</span> (aquí, un círculo). Si la torsión es nula obtienes un
    <strong>cilindro</strong>: producto global, dos bordes circulares, y la
    <span style="color:var(--vec)">sección</span> vuelve idéntica tras una vuelta — existe una sección
    global no nula. Con media vuelta (τ=1) obtienes la <strong>banda de Möbius</strong>: el borde es
    <em>una sola</em> curva que da dos vueltas, y la sección regresa <em>invertida</em> (compárala con el
    <span style="color:var(--vec-ghost)">fantasma</span> del inicio); no hay sección global no nula. Esa
    torsión es <strong>topología</strong>: localmente las dos tiras son indistinguibles. Arrastra para rotar.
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
    background: linear-gradient(180deg, rgba(255, 122, 89, 0.28), var(--panel));
    border: 1px solid var(--vec);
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
    width: 150px;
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
