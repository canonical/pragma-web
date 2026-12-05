<script lang="ts" module>
  import type { IconComponentProps } from "@canonical/svelte-ds-global";
  import { ExternalLinkIcon, HelpIcon } from "@canonical/svelte-ds-global";

  export { externalLinkIcon, helpIcon };
</script>

<!-- The icons of the item `createHelpItem` builds. -->
{#snippet helpIcon(iconProps: IconComponentProps)}<HelpIcon {...iconProps} />{/snippet}
{#snippet externalLinkIcon(iconProps: IconComponentProps)}<ExternalLinkIcon {...iconProps} />{/snippet}
