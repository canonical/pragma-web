<script lang="ts">
  import type { ImageProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds card-image";

  const { class: className, alt, ...rest }: ImageProps = $props();
</script>

<img class={[componentCssClassName, className]} {alt} {...rest} />

<!-- @component
`Card.Image` is a full-bleed image spanning the card's width, with no
padding.

`import { Card } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Card>
  <Card.Image src="/image.png" alt="" />
  <Card.Content><p class="p">Body</p></Card.Content>
</Card>
```

@implements ds:global.subcomponent.card-image
-->
