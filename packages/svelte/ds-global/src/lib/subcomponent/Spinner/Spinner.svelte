<script lang="ts">
  import { SpinnerIcon } from "../../component/Icon/index.js";
  import type { SpinnerProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "spinner";

  const { class: className, ...rest }: SpinnerProps = $props();
</script>

<SpinnerIcon {...rest} class={[componentCssClassName, className]} />

<!-- @component
An indeterminate activity indicator: the `spinner` icon (the Canonical
"circle of friends") rotating continuously to signal that work is in progress.
It is the generated `SpinnerIcon` with the `spinner` class, so it shares
`Icon`'s rendering and accessibility model — the glyph is inline and draws on
first paint, decorative by default, exposed as a named `img` when given an
`aria-label`/`aria-labelledby` — and adds the continuous rotation, which
pauses under `prefers-reduced-motion`.

`import { Spinner } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Spinner aria-label="Loading" />
```

@implements ds:global.subcomponent.spinner
-->
