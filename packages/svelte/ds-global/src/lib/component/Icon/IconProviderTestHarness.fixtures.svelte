<script lang="ts">
  import type { IconName } from "@canonical/ds-assets";
  import UserIcon from "./glyphs/UserIcon.svelte";
  import Icon from "./Icon.svelte";
  import IconProvider from "./IconProvider.svelte";
  import { square } from "./test.fixtures.svelte";

  type Props = {
    /** The name of the first icon, which renders before the user icons. */
    lead?: IconName;
    /** How many user icons follow it. */
    users?: number;
  };

  const { lead = "user", users = 2 }: Props = $props();
</script>

<IconProvider><Icon icon={lead} data-testid="lead" children={square} />{#each { length: users }, index (index)}<UserIcon data-testid={`user-${index}`} />{/each}</IconProvider>
