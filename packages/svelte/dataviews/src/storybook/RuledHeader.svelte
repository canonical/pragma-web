<script lang="ts">
  const {
    text,
    rule,
  }: {
    /** The heading's own text. */
    text: string;
    /** The column's sizing rule, stated under its name. */
    rule: string;
  } = $props();
</script>

{text}<br /><span style="font-weight: var(--typography-text-primary-font-weight)">{rule}</span>

<!-- @component
A heading that states its column's sizing rule under its name.
-->
