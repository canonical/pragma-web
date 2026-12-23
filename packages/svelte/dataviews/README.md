# @canonical/dataviews-svelte

The types of the Svelte 5 bindings for `@canonical/dataviews-core`. They are declared before the components are written, so that the interface can be judged and compiled against. Nothing here runs: the package is private and has no build.

- `src/lib` holds the types. Each component has a declaration, `<Name>.svelte.d.ts`, where its `<Name>.svelte` will stand.
- `src/examples` holds what the types accept, and in `RefusedCells.svelte` and `refused.types.test.ts` what they refuse.

| Entry | Holds |
| --- | --- |
| `.` | The root, its parts, `createColumns` and what reads the root |
| `./virtualization` | `virtualizeRows` |
| `./kit` | The adapters for SvelteKit 3, an optional peer that no other entry needs |

`bun run check` checks both.
