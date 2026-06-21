<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  // --- Geometría de la bola de rotaciones ---
  const R = 1.6; // radio visual de la bola = radio "π"
  const S = R / Math.PI; // factor de escala: punto p = S·α·n

  // --- Estado reactivo (Svelte 5 runes) ---
  let alpha = $state(Math.PI / 2); // ángulo de giro α (radianes), bruto (puede pasar de π)
  let azDeg = $state(0); // azimut del eje n (grados)
  let inclDeg = $state(90); // inclinación del eje n (grados)
  let playing = $state(autoMotion());
  let loopMode = $state('2pi'); // '2pi' (no contráctil) | '4pi' (contráctil)

  const speed = 0.014; // rad por frame durante la animación

  let container;
  let rebuildAxisFn; // asignada en onMount; la usa el $effect de abajo

  // --- Eje unitario n a partir de los sliders ---
  function nFrom(az, incl) {
    const a = (az * Math.PI) / 180;
    const b = (incl * Math.PI) / 180;
    return new THREE.Vector3(
      Math.sin(b) * Math.cos(a),
      Math.cos(b),
      Math.sin(b) * Math.sin(a)
    );
  }

  // Rotación canónica: reduce α a [0,π] eligiendo el eje correcto (±n).
  // Si α (mod 2π) supera π, la rotación equivale a (2π−α) sobre −n.
  function canonical(araw, n) {
    let a = araw % (2 * Math.PI);
    if (a < 0) a += 2 * Math.PI;
    const axis = n.clone();
    if (a > Math.PI) {
      a = 2 * Math.PI - a;
      axis.negate();
    }
    return { a, axis, pos: axis.clone().multiplyScalar(S * a) };
  }

  onMount(() => {
    const w = container.clientWidth;
    const h = 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.6, 2.4, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 9;

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dir = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dir.position.set(5, 6, 4);
    scene.add(dir);

    // --- Bola de radio π (superficie translúcida = borde de SO(3)) ---
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(R, 64, 48),
      new THREE.MeshPhongMaterial({
        color: 0x2a2740,
        transparent: true,
        opacity: 0.16,
        shininess: 20,
        specular: 0x444466,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    scene.add(ball);

    // --- Retícula esférica (el borde donde viven las antípodas) ---
    const gridMat = new THREE.LineBasicMaterial({ color: 0x4a4668, transparent: true, opacity: 0.45 });
    const grid = new THREE.Group();
    for (let k = 1; k < 6; k++) {
      const lat = (Math.PI * k) / 6 - Math.PI / 2;
      const r = R * Math.cos(lat);
      const y = R * Math.sin(lat);
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = (2 * Math.PI * i) / 64;
        pts.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
      }
      grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
    }
    for (let k = 0; k < 8; k++) {
      const lon = (Math.PI * k) / 4;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (Math.PI * i) / 48 - Math.PI / 2;
        pts.push(
          new THREE.Vector3(R * Math.cos(a) * Math.cos(lon), R * Math.sin(a), R * Math.cos(a) * Math.sin(lon))
        );
      }
      grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
    }
    scene.add(grid);

    // --- Identidad en el centro de la bola ---
    const identity = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xb9b3a0 })
    );
    scene.add(identity);

    // --- Eje de giro n (flecha desde el centro) ---
    const axisArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      R,
      0xddb061,
      0.18,
      0.1
    );
    axisArrow.line.material.transparent = true;
    axisArrow.line.material.opacity = 0.6;
    scene.add(axisArrow);

    // --- Diámetro guía (la "pista" del lazo: −Rn ··· centro ··· +Rn) ---
    const guideMat = new THREE.LineBasicMaterial({ color: 0x6a6a8a, transparent: true, opacity: 0.7 });
    const guide = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(), new THREE.Vector3(),
    ]), guideMat);
    scene.add(guide);

    // --- Puntos antípodas del borde (misma rotación, mismo color) ---
    const endMat = new THREE.MeshBasicMaterial({ color: 0xf0c674 });
    const endPlus = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), endMat);
    const endMinus = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), endMat);
    scene.add(endPlus, endMinus);

    // --- Punto = rotación actual ---
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xff7a59 })
    );
    scene.add(dot);

    // Reconstruye guía, flecha y puntos del borde al cambiar el eje
    function rebuildAxis() {
      const n = nFrom(azDeg, inclDeg);
      axisArrow.setDirection(n.clone().normalize());
      const plus = n.clone().multiplyScalar(R);
      const minus = n.clone().multiplyScalar(-R);
      guide.geometry.setFromPoints([minus, plus]);
      endPlus.position.copy(plus);
      endMinus.position.copy(minus);
    }
    rebuildAxis();
    rebuildAxisFn = rebuildAxis;

    // --- Bucle de animación ---
    let raf;
    function frame() {
      raf = requestAnimationFrame(frame);
      const target = loopMode === '4pi' ? 4 * Math.PI : 2 * Math.PI;
      if (playing) {
        alpha += speed;
        if (alpha >= target) alpha = 0;
      }
      const n = nFrom(azDeg, inclDeg);
      const { a, pos } = canonical(alpha, n);
      dot.position.copy(pos);

      // Resaltar los antípodas cuando estamos cerca del borde (α ≈ π)
      const near = Math.abs(a - Math.PI) < 0.18;
      const sc = near ? 1.6 : 1.0;
      endPlus.scale.setScalar(sc);
      endMinus.scale.setScalar(sc);
      endMat.color.set(near ? 0xffe39a : 0xf0c674);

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

  // Reconstruir guía/flecha/borde cuando cambie el eje (tras el montaje)
  $effect(() => {
    azDeg;
    inclDeg;
    rebuildAxisFn?.();
  });

  function startLoop(mode) {
    loopMode = mode;
    alpha = 0;
    playing = true;
  }

  // --- Lecturas ---
  let alphaDeg = $derived(Math.round((alpha * 180) / Math.PI));
  let nVec = $derived(nFrom(azDeg, inclDeg));
  let nLabel = $derived(`(${nVec.x.toFixed(2)}, ${nVec.y.toFixed(2)}, ${nVec.z.toFixed(2)})`);
  let canonDeg = $derived(Math.round((canonical(alpha, nFrom(azDeg, inclDeg)).a * 180) / Math.PI));
  let loopLabel = $derived(loopMode === '4pi' ? 'Lazo 4π · SÍ contráctil' : 'Lazo 2π · NO contráctil');
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Ángulo α (giro)</span>
      <span class="val">{alphaDeg}°</span>
    </div>
    <div class="metric">
      <span class="label">Rotación canónica</span>
      <span class="val">{canonDeg}°</span>
    </div>
    <div class="metric">
      <span class="label">Eje n</span>
      <span class="val small">{nLabel}</span>
    </div>
  </div>

  <div class="readout">
    <div class="metric hl">
      <span class="label">Grupo fundamental</span>
      <span class="val">π₁(SO(3)) = ℤ₂</span>
    </div>
    <div class="metric hl">
      <span class="label">Cobertura doble</span>
      <span class="val">SU(2) = S³</span>
    </div>
    <div class="metric">
      <span class="label">Lazo actual</span>
      <span class="val small">{loopLabel}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (playing = !playing)}>{playing ? '⏸ Pausa' : '▶ Reproducir'}</button>
    <button onclick={() => startLoop('2pi')}>↻ Lazo 2π</button>
    <button onclick={() => startLoop('4pi')}>↻↻ ×2 (4π)</button>
    <button onclick={() => { alpha = 0; playing = false; }}>↺ Reiniciar</button>
    <label>
      Ángulo α
      <input type="range" min="0" max={2 * Math.PI} step="0.01" bind:value={alpha} oninput={() => (playing = false)} />
    </label>
    <label>
      Azimut del eje
      <input type="range" min="0" max="360" step="1" bind:value={azDeg} />
    </label>
    <label>
      Inclinación del eje
      <input type="range" min="0" max="180" step="1" bind:value={inclDeg} />
    </label>
  </div>

  <p class="caption">
    SO(3) es la <strong>bola de radio π</strong>: una rotación es el eje
    <span style="color:var(--brass)">n</span> por un ángulo α∈[0,π], dibujada como el punto
    <span style="color:var(--vec)">naranja</span> p = (R/π)·α·n. En el <span style="color:var(--geo)">borde</span>
    (α=π) cada punto y su <span style="color:#f0c674">antípoda</span> son <strong>la misma rotación</strong>:
    al pasar α de π el punto cruza el borde y reaparece en el lado opuesto. Un giro de
    <strong>2π</strong> (centro→borde→[salto]→centro) es un lazo cerrado pero <strong>NO contráctil</strong>
    — de ahí el signo − del espinor y el truco del cinturón. El doble, <strong>4π</strong>, sí es contráctil.
    Como π₁(SO(3))=ℤ₂, su cobertura universal SU(2)=S³ lo envuelve <strong>dos veces</strong>. Arrastra para rotar.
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
  .metric .val.small {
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
