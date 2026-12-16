# Layer stack

Use `desk-layer-stack` to explain a vertical model with a short name per plate and a full explanation alongside it. The ordered notes follow the diagram on narrow screens. Every explanation stays visible when a layer is selected.

```html
<desk-layer-stack label="Quality contracts">
  <p>Criteria refine promises.</p>
</desk-layer-stack>
<script type="module">
  import "@canonical/lit-desk/LayerStack";
  document.querySelector("desk-layer-stack").layers = [
    { id: "promise", label: "Promise", subtitle: "intent",
      description: "A keyboard user can access every menu action.",
      down: "refined by", up: "refines" },
    { id: "criterion", label: "Criterion", subtitle: "release truth",
      description: "Every menu action can receive keyboard focus." }
  ];
</script>
```

Supply unique IDs in top-to-bottom order. On each layer, `down` reads towards its successor and `up` reads back from that successor. Keep these verbs short. Optional `tag`, `meta` and `color` add context and a plate tint. Replace the array to update the model.

Set `selected` to a layer ID. Activating a plate or its note heading toggles the same highlight and emits a bubbling `layer-select` event with `detail.id`, undefined when cleared. Empty data shows the original HTML.
