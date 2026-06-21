<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Estado reactivo (Svelte 5 runes) ---
  // |ψ⟩ = cos(η)|00⟩ + sin(η)|11⟩,  η ∈ [0, π/4]
  let eta = $state(0.5); // empieza en un estado parcialmente entrelazado
  let spin = $state(autoMotion()); // rotación sutil de la escena

  let container;
  let updateFn; // asignada en onMount; la usa el $effect de abajo

  const R = 1.0; // radio de cada esfera
  const CX = 1.65; // semiseparación entre centros en x

  // Etiqueta de texto como sprite (CanvasTexture).
  function makeLabel(text, color, scale = 1) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.font = 'bold 56px serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 48);
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(0.7 * scale, 0.26 * scale, 1);
    return { sp, tex, mat };
  }

  // Vector de Bloch reducido: diag(cos²η, sin²η) ⇒ apunta a |0⟩ (+y) con longitud |cos 2η|.
  function blochLength(e) {
    return Math.abs(Math.cos(2 * e));
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 2.0, 6.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 14;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.1);
    dir.position.set(5, 6, 4);
    scene.add(dir);

    // Grupo que gira lentamente (rotación sutil gateada por autoMotion).
    const world = new THREE.Group();
    scene.add(world);

    const disposables = [];

    // Construye una esfera de Bloch completa centrada en (cx, 0, 0).
    function createBloch(cx, name, nameColor) {
      const g = new THREE.Group();
      g.position.set(cx, 0, 0);
      world.add(g);

      // Esfera
      const sphereGeo = new THREE.SphereGeometry(R, 56, 40);
      const sphereMat = new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.55,
        shininess: 30,
        specular: 0x444466,
      });
      g.add(new THREE.Mesh(sphereGeo, sphereMat));
      disposables.push(sphereGeo, sphereMat);

      // Retícula lat/long
      const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.5 });
      disposables.push(gridMat);
      for (let k = 1; k < 6; k++) {
        const lat = (Math.PI * k) / 6 - Math.PI / 2;
        const r = R * Math.cos(lat);
        const y = R * Math.sin(lat);
        const pts = [];
        for (let i = 0; i <= 56; i++) {
          const a = (2 * Math.PI * i) / 56;
          pts.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        g.add(new THREE.Line(geo, gridMat));
        disposables.push(geo);
      }
      for (let k = 0; k < 6; k++) {
        const lon = (Math.PI * k) / 3;
        const pts = [];
        for (let i = 0; i <= 40; i++) {
          const a = (Math.PI * i) / 40 - Math.PI / 2;
          pts.push(
            new THREE.Vector3(R * Math.cos(a) * Math.cos(lon), R * Math.sin(a), R * Math.cos(a) * Math.sin(lon))
          );
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        g.add(new THREE.Line(geo, gridMat));
        disposables.push(geo);
      }

      // Eje vertical guía
      const axisMat = new THREE.LineBasicMaterial({ color: 0x6a6488, transparent: true, opacity: 0.45 });
      disposables.push(axisMat);
      const axGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -R * 1.12, 0),
        new THREE.Vector3(0, R * 1.12, 0),
      ]);
      g.add(new THREE.Line(axGeo, axisMat));
      disposables.push(axGeo);

      // Polos |0⟩ (norte) y |1⟩ (sur)
      const dotGeo = new THREE.SphereGeometry(0.04, 12, 12);
      disposables.push(dotGeo);
      const C0 = '#5fb6d6';
      for (const pole of [
        { v: new THREE.Vector3(0, 1, 0), t: '|0⟩' },
        { v: new THREE.Vector3(0, -1, 0), t: '|1⟩' },
      ]) {
        const m = new THREE.MeshBasicMaterial({ color: C0 });
        const pt = new THREE.Mesh(dotGeo, m);
        pt.position.copy(pole.v.clone().multiplyScalar(R));
        g.add(pt);
        disposables.push(m);
        const lbl = makeLabel(pole.t, C0);
        lbl.sp.position.copy(pole.v.clone().multiplyScalar(R * 1.28));
        g.add(lbl.sp);
        disposables.push(lbl.tex, lbl.mat);
      }

      // Rótulo del cúbit (A / B) sobre la esfera
      const tag = makeLabel(name, nameColor, 1.1);
      tag.sp.position.set(0, R * 1.62, 0);
      g.add(tag.sp);
      disposables.push(tag.tex, tag.mat);

      // Halo de mezcla (esfera translúcida en el centro; crece con la mezcla)
      const haloGeo = new THREE.SphereGeometry(R, 32, 24);
      const haloMat = new THREE.MeshPhongMaterial({
        color: 0xff7a59,
        transparent: true,
        opacity: 0.18,
        shininess: 10,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      g.add(halo);
      disposables.push(haloGeo, haloMat);

      // Vector de Bloch (flecha --vec del centro hacia |0⟩)
      const arrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, 0),
        R,
        0xff7a59,
        0.18,
        0.11
      );
      g.add(arrow);

      // Puntito en la punta de la flecha (estado puro toca la superficie)
      const tipGeo = new THREE.SphereGeometry(0.06, 16, 16);
      const tipMat = new THREE.MeshBasicMaterial({ color: 0xff7a59 });
      const tip = new THREE.Mesh(tipGeo, tipMat);
      g.add(tip);
      disposables.push(tipGeo, tipMat);

      return { arrow, halo, tip };
    }

    const qa = createBloch(-CX, 'A', '#5fb6d6');
    const qb = createBloch(CX, 'B', '#5fb6d6');

    // Actualiza ambas esferas según η.
    function update() {
      const len = blochLength(eta); // |cos 2η| ∈ [0,1]
      const mix = 1 - len; // mezcla ∈ [0,1]
      for (const q of [qa, qb]) {
        const visible = len > 0.015;
        q.arrow.visible = visible;
        q.tip.visible = visible;
        if (visible) {
          const L = R * len;
          const head = Math.min(0.18, L * 0.45);
          q.arrow.setLength(L, head, head * 0.62);
          q.tip.position.set(0, L, 0);
        }
        // Halo: radio ~ mezcla, opacidad creciente con la mezcla.
        const hr = Math.max(0.0001, mix);
        q.halo.scale.setScalar(hr);
        q.halo.material.opacity = 0.05 + 0.28 * mix;
        q.halo.visible = mix > 0.01;
      }
    }
    update();
    updateFn = update;

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      if (spin) world.rotation.y += 0.0025;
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
      updateFn = null;
      controls.dispose();
      for (const d of disposables) d.dispose?.();
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  // Reaccionar a cambios de η tras el montaje de la escena.
  $effect(() => {
    eta;
    updateFn?.();
  });

  // --- Lecturas (derivadas) ---
  const LN2 = Math.log(2);
  let etaDeg = $derived(Math.round((eta * 180) / Math.PI));
  let blochLen = $derived(Math.abs(Math.cos(2 * eta)));
  let concurrence = $derived(Math.sin(2 * eta));
  let entropy = $derived(
    (() => {
      const p0 = Math.cos(eta) ** 2;
      const p1 = Math.sin(eta) ** 2;
      const term = (p) => (p <= 1e-12 ? 0 : -p * Math.log(p) / LN2);
      return term(p0) + term(p1);
    })()
  );
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">η (parámetro)</span>
      <span class="val">{etaDeg}°</span>
    </div>
    <div class="metric">
      <span class="label">Longitud de Bloch |cos 2η|</span>
      <span class="val">{blochLen.toFixed(3)}</span>
    </div>
    <div class="metric">
      <span class="label">Entropía de entrelazamiento</span>
      <span class="val">{entropy.toFixed(3)} bit</span>
    </div>
    <div class="metric hl">
      <span class="label">Concurrencia C = sin 2η</span>
      <span class="val">{concurrence.toFixed(3)}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (eta = 0)} title="Estado producto |00⟩">Producto (η=0)</button>
    <button onclick={() => (eta = Math.PI / 4)} title="Estado de Bell">Bell (η=45°)</button>
    <button onclick={() => (spin = !spin)}>{spin ? '⏸ Quieto' : '↻ Girar'}</button>
    <label>
      η (0 … π/4)
      <input type="range" min="0" max={Math.PI / 4} step="0.005" bind:value={eta} />
    </label>
  </div>

  <p class="caption">
    Dos cúbits en el estado conjunto <strong>|ψ⟩ = cos η |00⟩ + sin η |11⟩</strong>. Ese estado
    <em>global</em> siempre es <strong>puro</strong>, pero el entrelazamiento no cabe dentro de una sola
    esfera de Bloch: cada parte se describe por su matriz densidad reducida diag(cos²η, sin²η), cuyo
    <span style="color:var(--vec)">vector de Bloch</span> apunta a
    <span style="color:var(--geo)">|0⟩</span> con longitud |cos 2η|. En
    <strong>η = 0</strong> (producto |00⟩) la flecha toca la superficie: cada cúbit está en un estado
    puro. Al subir η la flecha <span style="color:var(--vec)">se encoge hacia el centro</span> y crece un
    <span style="color:var(--vec)">halo</span> de mezcla; en <strong>η = 45°</strong> (estado de Bell) la
    flecha desaparece: cada parte es <strong>máximamente mixta</strong> aunque el todo siga siendo puro.
    La información vive en la <strong>correlación</strong> (concurrencia C = sin 2η), no en las partes:
    geometría bipartita. Arrastra para rotar.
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
    font-size: 1.35rem;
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
    font-weight: 700;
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
