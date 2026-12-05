<script lang="ts" module>
  export { masked, square };
</script>

{#snippet square()}<path d="M1 1h14v14H1z" fill="currentColor"></path>{/snippet}

{#snippet masked(id: string)}<defs><mask id="{id}-cutout"><rect width="16" height="16" fill="white"></rect><rect x="4" y="4" width="8" height="8" fill="black"></rect></mask></defs><rect width="16" height="16" fill="currentColor" mask="url(#{id}-cutout)"></rect>{/snippet}
