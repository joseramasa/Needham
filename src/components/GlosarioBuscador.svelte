<script>
  import { onMount } from 'svelte';

  // Categorías recibidas desde la página (Astro)
  let { cats = [] } = $props();

  let query = $state('');
  let activeCat = $state('todas');
  let count = $state(0);
  let total = $state(0);

  let nodes = [];

  function norm(s) {
    return s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, ''); // sin tildes
  }

  function apply() {
    const q = norm(query.trim());
    let shown = 0;
    for (const el of nodes) {
      const kw = el.dataset.kw || '';
      const cat = el.dataset.cat || '';
      const matchQ = !q || kw.includes(q);
      const matchC = activeCat === 'todas' || cat === activeCat;
      const show = matchQ && matchC;
      el.style.display = show ? '' : 'none';
      if (show) shown++;
    }
    count = shown;
    // ocultar cabeceras de grupo vacías
    document.querySelectorAll('[data-group]').forEach((g) => {
      const cat = g.getAttribute('data-group');
      const any = nodes.some((n) => n.dataset.cat === cat && n.style.display !== 'none');
      g.style.display = any ? '' : 'none';
    });
  }

  onMount(() => {
    nodes = Array.from(document.querySelectorAll('[data-glo]'));
    total = nodes.length;
    count = total;
    apply();
  });

  $effect(() => {
    query;
    activeCat;
    if (nodes.length) apply();
  });
</script>

<div class="buscador">
  <input
    type="search"
    placeholder="Buscar término… (p. ej. holonomía, K, geodésica)"
    bind:value={query}
    aria-label="Buscar en el glosario"
  />
  <div class="chips">
    <button class:active={activeCat === 'todas'} onclick={() => (activeCat = 'todas')}>Todas</button>
    {#each cats as c}
      <button class:active={activeCat === c} onclick={() => (activeCat = c)}>{c}</button>
    {/each}
  </div>
  <p class="count">{count} de {total} términos</p>
</div>

<style>
  .buscador {
    margin: 1.5rem 0 2rem;
  }
  input[type='search'] {
    width: 100%;
    padding: 0.7rem 1rem;
    font-size: 1rem;
    font-family: var(--font-sans);
    background: var(--bg-soft);
    border: 1px solid var(--line);
    border-radius: 10px;
    color: var(--ink);
  }
  input[type='search']:focus {
    outline: none;
    border-color: var(--curtain-bright);
  }
  .chips {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin: 0.8rem 0 0.4rem;
  }
  .chips button {
    background: var(--bg-soft);
    color: var(--ink-dim);
    border: 1px solid var(--line);
    padding: 0.35rem 0.8rem;
    border-radius: 999px;
    cursor: pointer;
    font-family: var(--font-sans);
    font-size: 0.82rem;
  }
  .chips button.active {
    background: var(--curtain);
    color: var(--ink);
    border-color: var(--curtain-bright);
  }
  .chips button:hover:not(.active) {
    border-color: var(--ink-faint);
  }
  .count {
    font-family: var(--font-sans);
    font-size: 0.8rem;
    color: var(--ink-faint);
    margin: 0.3rem 0 0;
  }
</style>
