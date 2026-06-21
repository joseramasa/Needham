<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado (Svelte 5 runes) ---
  // Palabra de trenza: array de generadores { gen: 0|1, inv: bool }
  //   gen 0 = σ1 (cruza hebras de slots 1–2), gen 1 = σ2 (cruza slots 2–3)
  let word = $state([]);
  let theta = $state(Math.PI / 2); // fase aniónica por cruce (0=bosón, π=fermión)
  let spin = $state(autoMotion()); // rotación automática para apreciar el over/under

  const MAX = 14; // tope de generadores (evita trenzas inmanejables)

  // --- Geometría temporal ---
  const SPACING = 1.0; // separación entre slots en X
  const SEG_H = 1.15; // altura (tiempo) de cada nivel/cruce
  const PAD = 0.7; // tramo recto de entrada/salida
  const BUMP = 0.34; // offset en Z del cruce (over/under)
  const RADIUS = 0.075; // radio de los tubos
  const SAMP = 22; // muestras por nivel

  const COLORS = [0x5fb6d6, 0xff7a59, 0xb98cff]; // hebra A, B, C

  const slotX = (i) => (i - 1) * SPACING;
  const smooth = (u) => u * u * (3 - 2 * u);

  // Simula la trenza: devuelve, por hebra, su slot en cada nivel y el signo Z de cada cruce.
  function simulate(w) {
    const posByStrand = [[0], [1], [2]]; // posByStrand[s][k] = slot de la hebra s en el nivel k
    const zSign = [[], [], []]; // zSign[s][k] = +1/-1 si la hebra s cruza en el nivel k, 0 si no
    const strandSlot = [0, 1, 2]; // slot actual de cada hebra
    for (let k = 0; k < w.length; k++) {
      const a = w[k].gen; // slots implicados: a y a+1
      const inv = w[k].inv;
      // hebras que ocupan los slots a y a+1
      let sLeft = -1,
        sRight = -1;
      for (let s = 0; s < 3; s++) {
        if (strandSlot[s] === a) sLeft = s;
        else if (strandSlot[s] === a + 1) sRight = s;
      }
      // convención: σ ⇒ la hebra que va de izquierda→derecha pasa por delante (+z)
      //             σ⁻¹ ⇒ al revés
      const leftSign = inv ? -1 : +1;
      for (let s = 0; s < 3; s++) {
        if (s === sLeft) zSign[s][k] = leftSign;
        else if (s === sRight) zSign[s][k] = -leftSign;
        else zSign[s][k] = 0;
      }
      // intercambia los dos slots adyacentes
      strandSlot[sLeft] = a + 1;
      strandSlot[sRight] = a;
      for (let s = 0; s < 3; s++) posByStrand[s].push(strandSlot[s]);
    }
    return { posByStrand, zSign, finalSlot: strandSlot.slice() };
  }

  // Puntos de una hebra a lo largo del tiempo (Y)
  function strandPoints(s, sim) {
    const N = word.length;
    const pts = [];
    const x0 = slotX(sim.posByStrand[s][0]);
    if (N === 0) {
      // identidad: línea recta vertical
      const H = 3.2;
      pts.push(new THREE.Vector3(x0, 0, 0));
      pts.push(new THREE.Vector3(x0, H, 0));
      return pts;
    }
    pts.push(new THREE.Vector3(x0, 0, 0));
    pts.push(new THREE.Vector3(x0, PAD, 0));
    for (let k = 0; k < N; k++) {
      const from = sim.posByStrand[s][k];
      const to = sim.posByStrand[s][k + 1];
      const xa = slotX(from);
      const xb = slotX(to);
      const crossing = from !== to;
      const sign = sim.zSign[s][k] || 0;
      for (let i = 1; i <= SAMP; i++) {
        const u = i / SAMP;
        const x = xa + (xb - xa) * smooth(u);
        const z = crossing ? sign * BUMP * Math.sin(Math.PI * u) : 0;
        const y = PAD + (k + u) * SEG_H;
        pts.push(new THREE.Vector3(x, y, z));
      }
    }
    const yTop = PAD + N * SEG_H;
    pts.push(new THREE.Vector3(slotX(sim.posByStrand[s][N]), yTop + PAD, 0));
    return pts;
  }

  let container;
  let rebuildFn; // asignada en onMount; la invoca el $effect de abajo

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.6, 1.4, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 12;

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dir.position.set(4, 6, 6);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x99aaff, 0.4);
    dir2.position.set(-5, 2, -4);
    scene.add(dir2);

    // Eje de tiempo (vertical, tenue) a un costado
    const axisMat = new THREE.LineDashedMaterial({
      color: 0x6a6488,
      transparent: true,
      opacity: 0.5,
      dashSize: 0.18,
      gapSize: 0.12,
    });
    const axis = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-1.9, -3, 0),
        new THREE.Vector3(-1.9, 3, 0),
      ]),
      axisMat
    );
    axis.computeLineDistances();
    scene.add(axis);

    // Grupo de la trenza (se reconstruye al cambiar la palabra)
    const braid = new THREE.Group();
    scene.add(braid);

    const strandMats = COLORS.map(
      (c) => new THREE.MeshPhongMaterial({ color: c, shininess: 40, specular: 0x333344 })
    );
    const anyonMats = COLORS.map((c) => new THREE.MeshBasicMaterial({ color: c }));

    function clearGroup(g) {
      while (g.children.length) {
        const c = g.children.pop();
        c.geometry?.dispose();
      }
    }

    function rebuild() {
      clearGroup(braid);
      const sim = simulate(word);
      const N = word.length;
      const totalH = N === 0 ? 3.2 : 2 * PAD + N * SEG_H;
      braid.position.y = -totalH / 2; // centra verticalmente

      for (let s = 0; s < 3; s++) {
        const pts = strandPoints(s, sim);
        const curve = new THREE.CatmullRomCurve3(pts);
        const tubular = Math.max(64, pts.length * 4);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, tubular, RADIUS, 12, false),
          strandMats[s]
        );
        braid.add(tube);

        // Anión (partícula) en la base de cada worldline
        const sph = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), anyonMats[s]);
        sph.position.copy(pts[0]);
        braid.add(sph);
      }
    }

    rebuild();
    rebuildFn = rebuild;

    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (spin) braid.rotation.y += 0.006;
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
      clearGroup(braid);
      strandMats.forEach((m) => m.dispose());
      anyonMats.forEach((m) => m.dispose());
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  // Reconstruir la trenza cuando cambie la palabra (tras montar la escena)
  $effect(() => {
    word;
    rebuildFn?.();
  });

  // --- Acciones ---
  function add(gen, inv) {
    if (word.length >= MAX) return;
    word = [...word, { gen, inv }];
  }
  const undo = () => (word = word.slice(0, -1));
  const clear = () => (word = []);

  // --- Lecturas derivadas ---
  const genLabel = (g) => (g.gen === 0 ? 'σ1' : 'σ2') + (g.inv ? '⁻¹' : '');
  let crossings = $derived(word.length);
  let wordStr = $derived(word.length ? word.map(genLabel).join(' ') : 'identidad (sin cruces)');
  let totalPhase = $derived(crossings * theta);
  let phaseInPi = $derived((totalPhase / Math.PI).toFixed(2));
  let thetaInPi = $derived((theta / Math.PI).toFixed(2));
  let statKind = $derived(
    theta < 0.05 ? 'bosón (fase 0)' : Math.abs(theta - Math.PI) < 0.05 ? 'fermión (fase π)' : 'anión'
  );
  let permStr = $derived(
    (() => {
      const { finalSlot } = simulate(word);
      return [0, 1, 2].map((s) => `${s + 1}→${finalSlot[s] + 1}`).join('   ');
    })()
  );
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric wide">
      <span class="label">Palabra de trenza</span>
      <span class="val word">{wordStr}</span>
    </div>
    <div class="metric">
      <span class="label">Cruces</span>
      <span class="val">{crossings}</span>
    </div>
    <div class="metric">
      <span class="label">Permutación de hebras</span>
      <span class="val perm">{permStr}</span>
    </div>
    <div class="metric hl">
      <span class="label">Fase total = cruces · θ</span>
      <span class="val">{phaseInPi}π <span class="sub">({statKind})</span></span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => add(0, false)}>σ1</button>
    <button onclick={() => add(1, false)}>σ2</button>
    <button onclick={() => add(0, true)}>σ1⁻¹</button>
    <button onclick={() => add(1, true)}>σ2⁻¹</button>
    <button onclick={undo}>↶ deshacer</button>
    <button onclick={clear}>✕ borrar</button>
    <button onclick={() => (spin = !spin)}>{spin ? '⏸ girar' : '▶ girar'}</button>
    <label>
      Fase aniónica θ ({thetaInPi}π)
      <input type="range" min="0" max={Math.PI} step="0.01" bind:value={theta} />
    </label>
  </div>

  <p class="caption">
    Las tres <span style="color:var(--geo)">worldlines</span> suben en el eje vertical (=
    <strong>tiempo</strong>): cada generador σ intercambia dos hebras adyacentes, pasando una por
    <strong>encima</strong> y otra por <strong>debajo</strong> (σ vs σ⁻¹ = quién va por delante). El
    grupo de trenzas es <strong>no conmutativo</strong>: el orden de los cruces importa (σ1 σ2 ≠ σ2 σ1).
    En 2D intercambiar dos veces volvería a la identidad, pero en 3D la trenza σ σ ≠ identidad: hay una
    obstrucción topológica (el grupo fundamental π₁), la misma del truco del cinturón. Los
    <span style="color:var(--vec)">aniones</span> acumulan una <strong>fase</strong> por cada cruce
    (0 = bosón, π = fermión, intermedio = anión). Se cumple la relación de Yang–Baxter
    σ1 σ2 σ1 = σ2 σ1 σ2. Arrastra para girar y apreciar el over/under.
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
    flex: 1 1 22%;
    background: var(--panel);
    border-radius: 8px;
    padding: 0.5rem 0.7rem;
    font-family: var(--font-sans);
  }
  .metric.wide {
    flex: 1 1 100%;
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
  .metric .val.word {
    font-size: 1.2rem;
    letter-spacing: 0.08em;
    color: var(--ink);
  }
  .metric .val.perm {
    font-size: 1.05rem;
    color: var(--geo);
  }
  .metric .sub {
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--ink-dim);
  }
  .controls {
    display: flex;
    gap: 0.6rem;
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
