<script lang="ts">
  import type { FooterProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds card-footer";

  const { class: className, children, ...rest }: FooterProps = $props();
</script>

<div class={[componentCssClassName, className]} {...rest}>
  {@render children()}
</div>

<!-- @component
`Card.Footer` is a padded section pinned to the bottom of the card. It holds
tags and labels in a wrapping row, not CTAs or links.

`import { Card } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Card>
  <Card.Content><p class="p">Body</p></Card.Content>
  <Card.Footer><span class="p">LTS</span></Card.Footer>
</Card>
```

@implements ds:global.subcomponent.card-footer
-->
