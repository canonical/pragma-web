# Plan chart

Give the chart an ID to enable links such as `#launch/B`. Keep an ordinary HTML table alongside it so the plan remains readable without JavaScript.

```html
<desk-plan-chart id="launch" for="work" label="Publish the guide"></desk-plan-chart>
<table id="work">
  <thead><tr><th>Task</th><th>Status</th></tr></thead>
  <tbody>
    <tr id="A" data-needs="" data-period="0.1" data-kind="design" data-state="doing">
      <td><strong>Draw the cover</strong></td><td>In progress</td>
    </tr>
    <tr id="B" data-needs="A" data-period="0.2" data-kind="editorial">
      <td><strong>Approve the guide</strong></td><td>Planned</td>
    </tr>
  </tbody>
</table>
```

The chart asks for every column of the grid it stands in (`grid-column: 1 / -1`). In a desk page, put it directly in `main`, beside the sections, and it is as wide as the page. Inside a section it is as wide as that section.

Rows need a unique ID and a `data-needs` attribute listing prerequisite IDs separated by spaces. Use an empty string for independent work. The chart watches the table for changes. A short `data-label` overrides the first strong text. Use `data-band` for a workstream and `data-duration` for remaining effort. If the state is omitted, the chart reads the opening words in `td.s`. Prefer explicit states when the status column contains prose.

## Task kinds

The continuous 1px border and label identify the kind by colour. Code is blue, infrastructure teal, design purple, decisions amber, experiments pink and pull requests green. A symbol and a readable name repeat that information. Override the CSS colour using the optional `color` field. The kind describes the work and has no effect on readiness, dependencies or priority.

| Key | Label | Example |
| --- | --- | --- |
| `code` (default) | ‹› Code | Implement a feature |
| `infra` or `infrastructure` | ▦ Infrastructure | Provision a build worker |
| `design` | △ Design | Draw a flow |
| `decision` | ◇ Decision | Choose a direction |
| `experiment` | ○ Experiment | Test an assumption |
| `pull-request` | ↗ Pull request | Review a change |

Set the `kinds` property after registration. Each entry replaces one key. Unspecified defaults remain available. Unrecognised keys display their original name and a dot.

```js
const chart = document.querySelector("#launch");
chart.kinds = {
  editorial: { label: "Editorial", symbol: "¶", color: "light-dark(#854717, #ffbe91)" },
  design: { label: "Illustration", symbol: "△" },
};
```

To supply data directly, set `chart.tasks` to an array of `PlanTask` records. Replace the array after edits. It takes precedence over the table until set to `undefined`.

```js
chart.tasks = [
  { id: "A", label: "Draw the cover", kind: "design", state: "doing", duration: 2 },
  { id: "B", label: "Approve the guide", kind: "editorial", needs: ["A"], href: "#B" },
];
```

## Cards and other nodes

A code node is one pull request and has exactly one card, under the same ID. Work that needs two pull requests is two nodes. Other nodes stay in the plan without a card. The chart does not check this. The `desk-plan-ladder` skill in `canonical/pragma-core` states the rule for plans.

| Node | Kind | State | In the row |
| --- | --- | --- | --- |
| Code, one pull request | `code` | any | The ID cell links to the card. Add `a[data-pr]` once the review exists. |
| Decision taken | `decision` | `done` | The ID cell links to the decision record. |
| Decision still open | `decision` | `owner` | The question, and the recommendation if there is one. |
| Check or experiment done | `experiment` | `done` | What it found. |
| Study | a local kind such as `study`, added through `kinds` | any | Its question, and its result once done. |
| Work left with another team | any | `apart` | The team that holds it. |

```html
<tr id="D1" data-needs="" data-kind="decision" data-state="done">
  <td class="n"><a href="decisions.html#D1">D1</a></td>
  <td><strong>Print on recycled paper</strong></td>
</tr>
<tr id="D2" data-needs="" data-kind="decision" data-state="owner">
  <td class="n">D2</td>
  <td><strong>Sell the guide or give it away?</strong> Recommended: give it away.</td>
</tr>
<tr id="B1" data-needs="D1 D2" data-kind="code">
  <td class="n"><a href="cards.html#B1">B1</a></td>
  <td><strong>Build the order form</strong></td>
</tr>
<tr id="T1" data-needs="" data-kind="infra" data-state="apart">
  <td class="n">T1</td>
  <td><strong>Set up the tracker</strong> Left with the operations team.</td>
</tr>
```

The inspector leaves the `td.n` cell out of its description and links to the row through **Source row**, where the card or record link sits. With `chart.tasks`, set `href` to the card or record instead. A task graph file has no link field yet. Name the card in the node's `description`.

## Reading a plan

- `doing` displays **In progress** and a solid dot. A short ripple plays only when motion is allowed. Work already started keeps its state even with unfinished prerequisites.
- `planned` is the default. It displays **Ready** when every prerequisite is done and **Waiting** otherwise.
- `owner` marks a task waiting on the owner. `apart` marks work set aside. `done` satisfies a prerequisite. `unknown` flags a state for review.
- `view="now"` groups tasks by status and ranks each group by how many unique unfinished tasks depend on it. Counting stops at completed work. `view="table"` lists prerequisites explicitly. `view="steps"` shows [the steps](#steps). The default `view="graph"` shows dependencies from left to right. Each column adds one dependency step. Tasks in the same column can proceed in parallel once their prerequisites are met. Lanes separate workstreams. Horizontal distance does not measure duration. Grouping by period restarts the step count inside each period.
- The critical path is one longest chain of remaining work. Each duration defaults to one. Use the same positive unit throughout. Completed and set-aside work are excluded. Ties follow traversal order.
- Use `hide-done` to hide completed work and its edges in place. Lane and period totals include hidden tasks. Set `selected` to inspect a task without changing the address. User selections emit a bubbling `task-select` event with `detail.id`.
- Missing references, cycles, duplicate IDs, empty titles and invalid durations produce a diagnostic and leave the records readable in a table. These checks are independent of anatomy validation.

## Steps

`view="steps"` shows one column per step, with a small card for each task and no lines. A task's step is one more than the latest step of anything it needs. Tasks in the same step do not need each other. The steps fit the width when there is room and wrap when there is not, each under its own name.

Bands and their groups name the rows, in the order of the graph, and folding a group folds it in both views. A plan with only the default band has no row names. **By period** puts the period names over the steps and restarts the count inside each period, as in the graph. **Hide done** and **Critical path** remove cards, and a step with no card left, but never renumber the steps.

## Graph controls

A green fill and solid check badge indicate completion. In-progress work has a stronger accent fill and a solid dot. Ready tasks use plain paper, waiting tasks a grey wash and dashed circle, and owner decisions an amber wash and diamond. Selection adds an outer ring.

Scroll over the graph to zoom around the pointer. Use Fullscreen to expand the chart and Escape to return. Use the zoom slider to scale the graph from 25% to 175% around the centre of the viewport. Click the percentage to reset. Tasks and lines scale. Period names, group headings and lane names keep their size and stay in view: periods at the top, the others at the left. Hover over a shortened name to read it in full. Drag anywhere in the graph to pan, including over a task. You can drag a corner task to the centre of the canvas. Click a task to select it. Touch scrolling and keyboard navigation remain native.

Drag the divider or focus it and use the arrow keys to resize the inspector. Home and End take it to its limits. Double-click or press Enter to reset. On small screens the inspector sits below the graph. Use **Details** to close the inspector and give the canvas the full width. Select another task and reopen Details to read its description and links. Set `hide-inspector` (`hideInspector` in JavaScript) to start closed.

**By period** appears when at least one task has a `period` string such as `"0.10"` or `"2027 Q1"`. Table rows accept `data-period` and fall back to `data-release`. Use `by-period` or `byPeriod` to start grouped. Numeric versions sort by segment, so 0.2 precedes 0.10. Other labels follow their first appearance. Unscheduled work comes last.

Each period can span several dependency levels. **Hide done** and **Critical path** narrow the visible tasks without changing the underlying dependency model. The table and inspector show period labels even when grouping is off.

## JSON and acceptance criteria

Use the same task array in a local data block or assign a parsed array to `chart.tasks`. An explicit array takes precedence. The chart observes changes to the data block. No network request is needed.

```html
<desk-plan-chart for="plan-data" by-period></desk-plan-chart>
<script id="plan-data" type="application/json">
[
  {"id":"A","label":"Build the guide","period":"0.1","state":"doing",
   "pullRequest":"https://github.com/canonical/pragma-web/pull/1927",
   "acceptanceCriteria":["The guide opens offline.","All examples have captions."]},
  {"id":"B","label":"Review","kind":"decision","period":"0.2","needs":["A"]}
]
</script>
```

Criteria describe observable outcomes in the inspector. They do not change status or dependencies. In an HTML row, put them in `<ul data-criteria><li>…</li></ul>`. When generating data blocks from arbitrary text, escape less-than signs as `\u003c` in the serialized JSON.

Use an absolute HTTP or HTTPS URL in `pullRequest` to show a review link alongside the task details. In a source table, include a visible link such as `<a data-pr href="https://github.com/canonical/pragma-web/pull/1927">PR #1927</a>` in the task row. The original source link remains available separately. The chart makes no API requests.

## Task graphs

A plan can span several task graphs kept by different people. A task graph is a set of work nodes and what each needs, in no particular order. Keep each one as a JSON file of facts, and draw tables and charts from the files. [`graph.schema.json`](graph.schema.json) describes a task graph and [`plan.schema.json`](plan.schema.json) the manifest that puts several together.

```json
{ "graph": "build", "title": "Build", "owner": "the builders",
  "nodes": [
    { "id": "B1", "kind": "code", "label": "Read a record", "needs": ["spec:S3"], "state": "open" },
    { "id": "api", "kind": "graph", "graph": "api", "label": "The API", "needs": ["B1"] },
    { "id": "B2", "kind": "code", "label": "Ship", "needs": ["api:A4"], "state": "open" }
  ] }
```

An id is local inside a file. A node of another graph is written `graph:id`. Nodes may sit directly under `nodes`, or under `bands` of `{ "name", "nodes" }` to name workstreams.

### Nested bands

Set `groups` on a band to put it under one or more headings, outermost first. For example, two graphs can put their work under the same `Apps` heading by using that name as their first group.

```json
{
  "graph": "reader",
  "title": "Reader",
  "bands": [
    { "groups": ["Apps", "Desktop"], "name": "Build", "nodes": [
      { "id": "D", "label": "Open a document" }
    ] },
    { "groups": ["Apps", "Mobile"], "name": "Build", "nodes": [
      { "id": "M", "label": "Open on a phone", "needs": ["D"] }
    ] }
  ]
}
```

With `chart.tasks` use `groups: ["Apps", "Desktop"], band: "Build"` on each task. On a table row use `data-groups='["Apps","Desktop"]' data-band="Build"`. Omit the groups for a top-level band. Each name is literal, including spaces and slashes. The complete path identifies a lane. Siblings appear in the order they are first encountered.

Press a group heading to fold or reopen its descendants. Its count includes all tasks in the branch, including completed tasks hidden in place. Folding hides the tasks in the graph and in the steps, and their lines in the graph. Dependencies, period columns, task states and the selection stay intact. Selecting a task through a link, the inspector or the table opens its ancestors. Nested folds are remembered when their parent reopens.

### Composing and linking graphs

Set `chart.manifest`, or put the same object in a data block, with every graph already read. The chart makes no request.

```js
chart.manifest = { title: "Build", compose: [spec, build], link: { api } };
```

A manifest puts task graphs together in two ways.

- **`compose`** embeds: every node of those graphs is drawn in the same chart. Each task id is `graph:id`.
- **`link`** references from a distance: each of those graphs is one special node of kind `graph`, a doorway to a whole other graph. The node shows how many of its nodes are done.
- **Step inside.** Double-click the doorway, or press **Open this graph** in its inspector, and the chart shows the linked graph in full, in place. A button above the chart leads back. Inside, any other graph its nodes name is a doorway in turn.
- **Expand in place.** The **+** on the doorway draws the linked graph's nodes in the same chart, in a lane of their own. What the doorway needed, the linked graph's first nodes need. What waited on the whole graph waits on its last nodes. The **−** on that lane collapses it back to one node. Nothing is lost either way, since both are views of the same manifest.
- A node may wait on the whole linked graph (`"needs": ["api"]`) or on one node inside it (`"needs": ["api:A4"]`). Both resolve to the doorway. Its inspector names the node it is left at.
- A node of kind `graph` places the doorway in a composed graph and states what it needs. A linked graph that no node places is drawn on its own.
- Join a linked graph at one entry and leave it at one exit where you can. Several points are allowed and drawn like any other. The chart does not comment on them.
- A `graph:id` that names no composed or linked graph is still a missing task.

In a table, a linked graph is one row with `data-kind="graph"` whose id is the graph's name. Rows that need `name:id` resolve to it the same way.

A ladder is something else: one flattened ordering of a task graph, as a plan proposes it. These files carry no order, and the chart draws none.

Not drawn yet: the node a need waits on is not written on the edge itself.
