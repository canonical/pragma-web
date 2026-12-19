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

## In the header

| Field | Shown as |
| --- | --- |
| `unit`, `title` | The unit's id and name. Only `unit`, `version` and `goal` are required. |
| `kind` | What kind of work it is, such as "pull request" or "decision". |
| `version`, `supersedes` | "Version 2 · supersedes version 1". The earlier card is kept, and its approval does not carry over. |
| `approvedBy` | "Approved by …". Without it the header says "Needs approval". |
| `supersededBy` | "Superseded by …" in place of the approval, and the card steps back. A superseded card authorises no work. |
| `goal` | The intended result, as the lead under the header. |

`supersedes` and `supersededBy` take text, or `{ label, href }` to link to the other card.

## Fields

Every other field is shown as a heading and its value, in the order the card states its fields. A value is text, a list, or `{ label, href }` entries for links. An empty field is left out.

| Field | Default heading |
| --- | --- |
| `rationale` | Why now |
| `openQuestions` | Open questions. Marked with a bar, since a decision still needed stops approval. |
| `inScope`, `outOfScope` | In scope, Out of scope. Shown side by side when there is room. |
| `acceptance` | Accepted when |
| `dependsOn` | Depends on. Unit ids, as links when `hrefFor` is set. |
| `governedBy` | Governed by |
| `risks`, `estimate` | Risks, Estimate |

A card may carry any field of its own, such as `where` or `graphNodes`. It is shown under its key, written as words ("Graph nodes").

Set `labels` to replace a heading or to name a field of your own. Each entry replaces one heading. The rest keep their default.

```js
element.labels = {
  inScope: "Brings together",
  outOfScope: "Leaves out",
  acceptance: "Done when",
  graphNodes: "Tasks of the graph",
};
```
