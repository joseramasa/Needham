<script>
  /** @type {{ prompt: string, options: string[], answer: number, why: string }} */
  let { prompt, options, answer, why } = $props();

  let pick = $state(-1);
  const shown = $derived(pick >= 0);
  const ok = $derived(pick === answer);
</script>

<div class="quiz" class:shown class:ok class:bad={shown && !ok}>
  <p class="quiz-q">{prompt}</p>
  <div class="quiz-opts">
    {#each options as opt, i}
      <button
        type="button"
        class:sel={pick === i}
        class:right={shown && i === answer}
        class:wrong={pick === i && i !== answer}
        disabled={shown}
        onclick={() => (pick = i)}
      >
        {opt}
      </button>
    {/each}
  </div>
  {#if shown}
    <p class="quiz-why">
      {ok ? 'Sí. ' : 'No. '}{why}
    </p>
  {/if}
</div>
