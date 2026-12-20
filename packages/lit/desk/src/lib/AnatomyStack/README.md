# Anatomy stack (experimental)

Experimental: its attributes, markings and drawing rules may change in any release. Its stories sit under `_work_in_progress` in Storybook.

Import `@canonical/lit-desk/AnatomyStack` to register `desk-anatomy-stack`. It draws an anatomy as nested boxes, flat by default, and in 3D pulls the nesting levels apart into a stack of layers.

```html
<desk-anatomy-stack view="3d">
node:
  uri: global.component.card
  edges:
    - node: { role: title }
      relation: { cardinality: "1" }
    - node: { role: actions }
      relation: { slotName: actions, cardinality: "0..1" }
</desk-anatomy-stack>
```

Give the anatomy as the element's text, as the `source` attribute or property, or as a parsed object on `.anatomy`. Text may be YAML or JSON. The YAML parser loads the first time YAML is given.

| Input | Effect |
| --- | --- |
| `view` | `2d` (default) draws a flat sheet seen from the front. `3d` separates the nesting levels into layers. The 3D button switches between them. |
| `explode` | How far apart the layers are in 3D, from 0 to 1. The Separation range sets the same value. |
| `scroll` | In 3D the page scroll position sets `explode`: together as the element enters the viewport, fully apart as it nears the top. |
| Hover | In 3D the camera orbits the middle of the stack and eases towards the pointer, up to 36° either way. The centre of the canvas is always the front. |
| Drag | Turns the camera further and faster while held, up to 72° either way. On release a mouse eases back to where it points. On a touch screen the turn stays, the canvas does not scroll the page in 3D, and a double tap faces the front again. |
| Wheel | Zooms the drawing between 40% and 300%, in 2D and in 3D. A double-click restores the size and faces the front. With `scroll` set the wheel scrolls the page instead. |
| Hover or focus on a part | Lifts it and shows its slot, count and styles under the drawing. |

## Layout

The drawing shows the general layout an anatomy states, and nothing else of its styles. A flexbox lays its children out in its own direction, and a grid in its own columns, so a column never reads as a line. Colours, borders, type, paddings, fixed sizes and state values are not drawn. They are listed under the drawing when a part is hovered.

| Drawn | From |
| --- | --- |
| How the children are laid out | `layout.type`, `layout.direction`, `layout.align`, `layout.justify`, `layout.wrap`, `layout.grid.columns`, `spacing.gap*`. A gap is never below 0.25rem. A container is tagged `flex →`, `flex ↓` or `grid`. A grid's tag adds the number of columns it states (`grid · 8 cols`), and a grid that takes its columns from its parent is tagged `subgrid`. No track widths or shared lines are drawn. |
| Stacked children | A part that has styles but names no `layout.type` is ordinary block flow, so its children stack. A part with no styles at all keeps a compact wrapped row. |
| A child's place among its siblings | `layout.flex.*`, `layout.grid.column`, `layout.alignSelf`, and `size.width` when it fills |
| Inline or block | A part whose `layout.type` starts with `inline` has round corners and hugs its content. A block part is square and fills its row. |
| Out of the flow | A part with `layout.position` of `absolute`, `fixed` or `sticky` is tagged with that word and keeps its place in the tree. In 3D an `absolute` or `fixed` part floats one layer above its siblings. A `sticky` part still takes up room, so it stays level. |

The component's own boxes use the design system's spacing and stroke tokens.

## Markings

A dashed outline marks an optional part. Two copies underneath mark a repeated one. Slots take the link colour, referenced components the visited-link colour, and a dotted box holds the alternatives of a switch.
