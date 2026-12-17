# Grammar table

Use `desk-grammar-table` to answer “What can I do with this thing?” and “Where does this action work?” Supply two arrays in reading order. An applicable verb and entity meet at a dot.

```html
<desk-grammar-table id="errands">
  <p>Open a list or complete a task.</p>
</desk-grammar-table>
<script type="module">
  import "@canonical/lit-desk/GrammarTable";

  const table = document.querySelector("#errands");
  table.entities = [
    { name: "list", glyph: "■", vital: "Number of rows" },
    { name: "task", glyph: "Its row number", home: "The list" },
  ];
  table.verbs = [
    {
      name: "open", on: ["list", "task"], key: "Enter",
      force: "navigate", register: "moving",
      note: "Show the details of the selected item."
    },
    { name: "complete", on: ["task"], force: "edit", gesture: "Click" },
  ];
</script>
```

With a bundler or import map, import the module once. The default slot keeps a hand-written summary or table readable before registration and whenever either array is empty. In Lit bind the properties as `.entities` and `.verbs`. Replace arrays when editing the data.

## Authoring

- Each `GrammarEntity` needs a unique `name`. Its `glyph` names or draws a sign and `vital` says which single fact it carries.
- Each `GrammarVerb` needs a `name` and an `on` array of entity names or ids. Keep names and ids unambiguous. An empty array describes a movement with no object, selectable through its row heading. Unknown targets appear in the detail panel for correction.
- Both accept `id`, `home` and `note`. A verb can also specify `key`, `gesture`, `hint` and `unbound` for alternative access. Keys describe the product being documented. The table never installs those shortcuts.
- `force` describes what changes. The to-do example uses create, edit, schedule, organise and navigate. Supply your own words. When a verb has no force the filter uses its `register`, such as moving or acting.

## Reading

Search combines terms across a pair. Try `task enter` above. Search includes names, ids, signs, carried facts, homes, keys, gestures, registers and forces. Choose a force to narrow the results further. Reset clears both filters.

Verbs are grouped by force, falling back to register. Select a verb heading to highlight all its entities. Use Details to hide or restore the panel without changing the selection. Set `hide-details` to start with the panel closed. Entity headings stay on one line at 60°. Tab enters the selected cell. Left and right move between available actions in the row. Up and down select the nearest available entity on the adjacent row. Home selects the verb and End reaches the last applicable cell. Tab leaves the table. On narrow canvases the matrix scrolls independently and details move underneath it. Row and column headings stay visible while scrolling.
