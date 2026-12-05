<script lang="ts">
  import createIconRegistry from "./createIconRegistry.svelte.js";
  import { setIconRegistryContext } from "./iconRegistryContext.js";
  import type { IconProviderProps } from "./types.js";

  const { children }: IconProviderProps = $props();

  setIconRegistryContext(createIconRegistry());
</script>

{@render children()}

<!-- @component
Shares icon symbols across the icons inside it. The first instance of each
icon stamps its glyph once, as a `<symbol>`, and every other instance of that
icon references it with `<use href="#…">`, so a page that repeats an icon
carries its paths once. Wrap the application root, or any subtree that repeats
icons. Outside a provider, each icon stamps its own symbol.

The provider renders no element of its own.

`import { IconProvider } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<IconProvider>
  {@render children()}
</IconProvider>
```
-->
