<script lang="ts">
  import type { ContentProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds timeline-content";

  const { class: className, children, ...rest }: ContentProps = $props();
</script>

<div class={[componentCssClassName, className]} {...rest}>
  {@render children?.()}
</div>

<!-- @component
`Timeline.Content` holds the timeline's events, in order. Its children are
zero or more `Timeline.Event` elements.

`import { Timeline } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Timeline.Content>
  <Timeline.Event actor="Jane Smith" datetime="January 16, 2024">
    Reviewed and added comments
  </Timeline.Event>
</Timeline.Content>
```

@implements ds:global.subcomponent.timeline-content
-->
