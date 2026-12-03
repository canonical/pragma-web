<script lang="ts">
  import type { ContentProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds tile-content";

  const { class: className, children, ...rest }: ContentProps = $props();
</script>

<div class={[componentCssClassName, className]} {...rest}>
  {@render children()}
</div>

<!-- @component
`Tile.Content` is the Tile's main content area.

`import { Tile } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Tile>
  <Tile.Content><p class="p">Tile content</p></Tile.Content>
</Tile>
```

@implements ds:global.subcomponent.tile-content
-->
