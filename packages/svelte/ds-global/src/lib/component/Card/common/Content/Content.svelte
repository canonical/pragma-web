<script lang="ts">
  import type { ContentProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds card-content";

  const { class: className, children, ...rest }: ContentProps = $props();
</script>

<div class={[componentCssClassName, className]} {...rest}>
  {@render children()}
</div>

<!-- @component
`Card.Content` is the card's padded body: the core section of every card.

`import { Card } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Card>
  <Card.Content><p class="p">Body</p></Card.Content>
</Card>
```

@implements ds:global.subcomponent.card-content
-->
