<script>
  import { onMount } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  import { autoMotion } from '../../lib/motion';

  const TAU = Math.PI * 2;
  const FOURPI = Math.PI * 4;

  let alpha = $state(TAU); // ángulo de giro del asa, 0..4π
  let spinning = $state(autoMotion());

  let container;
  const H = 2.4; // alto de la cinta
  const halfW = 0.45; // semianchura de la cinta
  const N = 80; // segmentos a lo largo de s∈[0,1]

  let targetAlpha = null; // si !== null, animamos hacia este valor

  onMount(() => {
    const w = container.clientWidth;
    const h = 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.4, 1.6, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 11;
    controls.target.set(0, H / 2, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dl = new THREE.DirectionalLight(0xfff0d8, 1.0);
    dl.position.set(4, 6, 5);
    scene.add(dl);
    const dl2 = new THREE.DirectionalLight(0x8899ff, 0.35);
    dl2.position.set(-4, -2, -3);
    scene.add(dl2);

    // ---- LA CINTA (banda torcida) ----
    const bandGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(2 * (N + 1) * 3);
    bandGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const idx = [];
    for (let i = 0; i < N; i++) {
      const a = i * 2; // borde izq fila i
      const b = i * 2 + 1; // borde der fila i
      const c = (i + 1) * 2; // borde izq fila i+1
      const d = (i + 1) * 2 + 1; // borde der fila i+1
      idx.push(a, b, c, b, d, c);
    }
    bandGeo.setIndex(idx);

    const bandMat = new THREE.MeshPhongMaterial({
      color: 0x5fb6d6,
      transparent: true,
      opacity: 0.95,
      shininess: 45,
      specular: 0x335577,
      side: THREE.DoubleSide,
    });
    const band = new THREE.Mesh(bandGeo, bandMat);
    scene.add(band);

    const bandWire = new THREE.Mesh(
      bandGeo,
      new THREE.MeshBasicMaterial({ color: 0xbfe6f0, wireframe: true, transparent: true, opacity: 0.14 })
    );
    scene.add(bandWire);

    // línea central de la cinta (para leer el retorcido)
    const spineGeo = new THREE.BufferGeometry();
    const spinePos = new Float32Array((N + 1) * 3);
    spineGeo.setAttribute('position', new THREE.BufferAttribute(spinePos, 3));
    const spine = new THREE.Line(spineGeo, new THREE.LineBasicMaterial({ color: 0xd9b46a }));
    scene.add(spine);

    // ---- BASE FIJA (abajo) ----
    const baseMat = new THREE.MeshPhongMaterial({ color: 0x6b5a3a, shininess: 30 });
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(halfW * 1.5, halfW * 1.5, 0.08, 36), baseMat);
    basePlate.position.set(0, 0, 0);
    scene.add(basePlate);
    // flecha de referencia fija en la base (dirección +X, α=0)
    const baseArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0.06, 0),
      halfW * 1.4,
      0xc9a86a,
      0.16,
      0.1
    );
    scene.add(baseArrow);

    // ---- ASA / DISCO (arriba, rota con α) ----
    const handleMat = new THREE.MeshPhongMaterial({ color: 0xc97a45, shininess: 50, specular: 0x553 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(halfW * 1.5, halfW * 1.5, 0.08, 36), handleMat);
    handle.position.set(0, H, 0);
    scene.add(handle);
    // bandera del espinor: flecha que apunta según α
    const flag = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, H + 0.06, 0),
      halfW * 1.9,
      0xff7a59,
      0.22,
      0.14
    );
    scene.add(flag);

    // recalcula la geometría de la cinta para un α dado
    function updateBand(a) {
      const p = positions;
      const sp = spinePos;
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        const cx = 0,
          cy = s * H,
          cz = 0;
        // vector de anchura que gira con s
        const wx = halfW * Math.cos(a * s);
        const wz = halfW * Math.sin(a * s);
        // borde izquierdo (centro - w)
        p[i * 6 + 0] = cx - wx;
        p[i * 6 + 1] = cy;
        p[i * 6 + 2] = cz - wz;
        // borde derecho (centro + w)
        p[i * 6 + 3] = cx + wx;
        p[i * 6 + 4] = cy;
        p[i * 6 + 5] = cz + wz;
        // línea central
        sp[i * 3 + 0] = cx;
        sp[i * 3 + 1] = cy;
        sp[i * 3 + 2] = cz;
      }
      bandGeo.attributes.position.needsUpdate = true;
      bandGeo.computeVertexNormals();
      spineGeo.attributes.position.needsUpdate = true;

      // bandera y asa apuntan según α en s=1
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      flag.setDirection(dir);
      handle.rotation.y = -a; // sólo estético (cilindro es simétrico)
    }

    updateBand(alpha);

    let raf,
      dir = 1;
    function frame() {
      raf = requestAnimationFrame(frame);

      if (targetAlpha !== null) {
        // animación suave hacia un objetivo (botones)
        const diff = targetAlpha - alpha;
        if (Math.abs(diff) < 0.005) {
          alpha = targetAlpha;
          targetAlpha = null;
        } else {
          alpha += diff * 0.08;
        }
      } else if (spinning) {
        alpha += dir * 0.012;
        if (alpha >= FOURPI) {
          alpha = FOURPI;
          dir = -1;
        } else if (alpha <= 0) {
          alpha = 0;
          dir = 1;
        }
      }

      updateBand(alpha);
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
      bandGeo.dispose();
      spineGeo.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  });

  function goTo(a) {
    spinning = false;
    targetAlpha = a;
  }

  // --- readouts ---
  const deg = $derived((alpha * 180) / Math.PI);
  const inPi = $derived(alpha / Math.PI); // múltiplos de π
  const amp = $derived(Math.cos(alpha / 2)); // amplitud del espinor (con signo)
  const ampStr = $derived((amp >= 0 ? '+' : '−') + Math.abs(amp).toFixed(3));

  // estado cualitativo (paridad del espinor)
  const estado = $derived.by(() => {
    const eps = 0.12;
    if (Math.abs(alpha - TAU) < eps) return 'α=2π → −1 (no vuelve)';
    if (Math.abs(alpha - FOURPI) < eps) return 'α=4π → +1 (vuelve)';
    if (alpha < eps) return 'α=0 → +1 (identidad)';
    return amp >= 0 ? `cos(α/2)=+${amp.toFixed(2)} (par)` : `cos(α/2)=${amp.toFixed(2)} (impar)`;
  });
</script>

<div class="viz">
  <div class="canvas" bind:this={container}></div>

  <div class="readout">
    <div class="metric">
      <span class="label">Rotación <span style="color:var(--vec)">α</span></span>
      <span class="val">{deg.toFixed(0)}° · {inPi.toFixed(2)}π</span>
    </div>
    <div class="metric">
      <span class="label">Espinor cos(α/2)</span>
      <span class="val">{ampStr}</span>
    </div>
    <div class="metric hl">
      <span class="label">Estado SU(2)</span>
      <span class="val">{estado}</span>
    </div>
  </div>

  <div class="controls">
    <button onclick={() => (spinning = !spinning)}>{spinning ? '⏸ Pausa' : '▶ Girar'}</button>
    <button onclick={() => goTo(TAU)}>girar a 2π</button>
    <button onclick={() => goTo(FOURPI)}>girar a 4π</button>
    <button onclick={() => goTo(0)}>reset</button>
    <label>
      Ángulo α
      <input
        type="range"
        min="0"
        max={FOURPI}
        step="0.01"
        bind:value={alpha}
        oninput={() => {
          spinning = false;
          targetAlpha = null;
        }}
      />
    </label>
    <span class="legend">
      <span class="sw" style="background:#5fb6d6"></span> cinta (twist)
      <span class="sw" style="background:#ff7a59; margin-left:.8rem"></span> espinor
    </span>
  </div>

  <p class="caption">
    <strong>El truco del cinturón.</strong> El grupo de rotaciones del espacio,
    <strong>SO(3)</strong>, está cubierto <em>dos veces</em> por
    <strong>SU(2)</strong> (el de los espinores): la correspondencia es
    <strong>2:1</strong>. Un espinor evoluciona con
    <span style="color:var(--vec)">U = cos(α/2)·I − i·sen(α/2)·(n·σ)</span>, así que al girar el asa
    <strong>α = 2π</strong> la amplitud vale <strong>cos(π) = −1</strong>: el espinor
    <em>no</em> ha vuelto a su estado inicial, aunque el espacio sí. Hace falta
    <strong>α = 4π</strong> — <strong>cos(2π) = +1</strong> — para recuperar la identidad. Visualmente
    es la <span style="color:#7fcbe0">cinta</span>: torcida 2π no puedes destorcerla sin mover los
    extremos; torcida 4π <em>sí</em> puedes deshacer el lío pasando el asa alrededor (el clásico truco
    del cinturón). Es el mismo factor <strong>α/2</strong> que aparecía en las bandas de
    <span style="color:var(--brass)">Möbius</span> del Acto II.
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
    width: 160px;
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
