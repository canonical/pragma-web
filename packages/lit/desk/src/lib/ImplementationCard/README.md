# Implementation card (experimental)

Experimental: its fields and layout may change in any release. Its stories sit under `_work_in_progress` in Storybook.

Import `@canonical/lit-desk/ImplementationCard` to register `desk-implementation-card`. It shows a card: one version of the specification of a unit of work. Approval applies to that version, so the card always says whether it is approved and by whom.

```html
<desk-implementation-card id="b2">
  <article><h2>Read a record</h2><p>A page shows one record read from disk.</p></article>
</desk-implementation-card>
```

```js
document.getElementById("b2").card = {
  unit: "build:B2", title: "Read a record", version: "1",
  goal: "A page shows one record read from a file on disk, with no server.",
  inScope: ["A reader for one record file"],
  outOfScope: ["Writing or editing records"],
  acceptance: ["A valid file shows every field of its record."],
  dependsOn: ["build:B1", "spec:S3"],
  approvedBy: "the owner",
};
```

Until `card` is set the element shows its own content, so a page reads without scripts. [`card.schema.json`](card.schema.json) describes the object.

| Field | Shown as |
| --- | --- |
| `unit`, `title` | The unit's id and name in the header. Only `unit`, `version` and `goal` are required. |
| `version`, `amends` | "Version 2 · amends 1". An amendment is a new version. |
| `approvedBy` | "Approved by …" in the header. Without it the header says "Needs approval". |
| `goal`, `rationale` | The intended result as the lead, then why it matters now. |
| `openQuestions` | Decisions still needed, above the scope. |
| `inScope`, `outOfScope` | Two lists, side by side when there is room. |
| `acceptance` | "Accepted when": the conditions the outcome is judged against. |
| `dependsOn` | Ids of the units that come first. Set `hrefFor` to make them links. |
| `governedBy` | The decisions that govern the card, as text or as `{ label, href }`. |
| `risks`, `estimate` | Possible adverse outcomes, and the expected effort. |

A field a card does not state is left out.
