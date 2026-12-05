<script lang="ts">
  import type { HeaderProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds card-header";

  const { class: className, children, ...rest }: HeaderProps = $props();
</script>

<div class={[componentCssClassName, className]} {...rest}>
  {@render children()}
</div>

<!-- @component
`Card.Header` holds the card's title. It merges with a `Card.Content` that
follows it: no divider is drawn between them.

`import { Card } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Card>
  <Card.Header><h4>Title</h4></Card.Header>
  <Card.Content><p class="p">Body</p></Card.Content>
</Card>
```

@implements ds:global.subcomponent.card-header
-->
