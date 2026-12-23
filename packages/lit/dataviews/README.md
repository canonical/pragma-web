# @canonical/dataviews-lit

The types of the Lit bindings for `@canonical/dataviews-core`. They are declared before the elements are written, so that the interface can be judged and compiled against. Nothing here runs: the package is private and has no build.

- `src/lib` holds the types. What a template cannot check, and the element therefore refuses when it runs, is said on each property.
- `src/examples` holds what the types accept, and in `refused.types.test.ts` what they refuse.

| Entry | Holds |
| --- | --- |
| `.` | `createColumns`, the controllers, `observe` and every type; it registers no element |
| `./<Name>` | One element: importing it registers the tag, and its default export is the class |
| `./server` | `connectDataViews`, which needs the optional peer `@lit-labs/ssr` |
| `./virtualization` | `virtualizeRows` |

`bun run check` checks both.
