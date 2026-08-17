<script>
  let { children, tall = false } = $props();
</script>

<div class="viz" class:tall>
  {@render children()}
</div>
