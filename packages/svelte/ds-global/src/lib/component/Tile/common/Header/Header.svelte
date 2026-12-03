<script lang="ts">
  import type { HeaderProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds tile-header";

  const { class: className, children, ...rest }: HeaderProps = $props();
</script>

<div class={[componentCssClassName, className]} {...rest}>
  {@render children()}
</div>

<!-- @component
`Tile.Header` is the optional header row at the top of a Tile.

`import { Tile } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Tile>
  <Tile.Header><h5>Tile header</h5></Tile.Header>
  <Tile.Content><p class="p">Tile content</p></Tile.Content>
</Tile>
```

@implements ds:global.subcomponent.tile-header
-->
