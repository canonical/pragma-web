import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./CodeSnippet.js";
import type Component from "./CodeSnippet.js";

const meta = {
  title: "Desk/CodeSnippet",
  component: "desk-code-snippet",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<Component>;
export default meta;
type Story = StoryObj<Component>;

/** The authored block stays readable before registration and before its grammar arrives. */
export const Authored: Story = {
  render: () =>
    html`<desk-code-snippet><pre><code class="language-ts">// Count the open tasks in one lane.
export function open(tasks: Task[], lane = "now"): number {
  const pattern = /^done|dropped$/;
  return tasks.filter((task) => task.lane === lane && !pattern.test(task.state)).length;
}</code></pre></desk-code-snippet>`,
};

/** A file name adds a header and names the language by its extension. The copy button sits in the header. */
export const FileName: Story = {
  render: () =>
    html`<desk-code-snippet filename="src/pages.js">
const menu = document.getElementById("navigation");
menu.items = [{ label: "Overview", url: "index.html" }];
</desk-code-snippet>`,
};

/** The gutter stays in place while a long line scrolls, and is left out of selections and copies. */
export const LineNumbers: Story = {
  render: () =>
    html`<desk-code-snippet filename="src/open.ts" line-numbers .code=${samples.Typescript[1]}></desk-code-snippet>`,
};

/** Bare text needs no inner tags. Without a header the copy button appears on hover or keyboard focus. */
export const BareText: Story = {
  render: () =>
    html`<desk-code-snippet language="sh">
bun run build &amp;&amp; bun link
</desk-code-snippet>`,
};

const samples: Record<string, [language: string, code: string]> = {
  Bash: [
    "bash",
    '#!/usr/bin/env bash\n# Copy the reading bundle beside the pages.\nset -euo pipefail\nDESK_DIR="${1:-$HOME/desk}"\nfor file in reading.js languages; do\n  cp -r "node_modules/@canonical/lit-desk/dist/$file" "$DESK_DIR"\ndone\necho "Copied to $DESK_DIR"',
  ],
  C: [
    "c",
    "#include <stdio.h>\n\n/* Count the open tasks. */\ntypedef struct { const char *label; int done; } Task;\n\nint open_tasks(const Task *tasks, size_t count) {\n  int open = 0;\n  for (size_t i = 0; i < count; i++)\n    if (!tasks[i].done) open++;\n  return open;\n}",
  ],
  Cpp: [
    "cpp",
    "#include <algorithm>\n#include <string>\n#include <vector>\n\nstruct Task { std::string label; bool done = false; };\n\n// Count the open tasks.\ntemplate <typename Range>\nauto open_tasks(const Range& tasks) {\n  return std::count_if(tasks.begin(), tasks.end(),\n                       [](const Task& task) { return !task.done; });\n}",
  ],
  Css: [
    "css",
    '/* Repeat groups of four tracks. */\n:where(body > main) {\n  --gap: var(--grid-gutter, 1rem);\n  display: grid;\n  padding: 1.5rem;\n  color: light-dark(#191d22, #f2f3f5);\n}\n@media (max-width: 45rem) {\n  desk-menu:not(:defined)::before { content: "Menu"; }\n}',
  ],
  Diff: [
    "diff",
    '--- a/pages.js\n+++ b/pages.js\n@@ -1,4 +1,4 @@\n menu.items = [\n   { label: "Overview", url: "index.html" },\n-  { label: "Research", url: "research.html" }\n+  { label: "Studio", url: "studio.html" }\n ];',
  ],
  Dockerfile: [
    "dockerfile",
    '# Serve a desk as static files.\nFROM nginx:1.29-alpine AS desk\nARG DESK_DIR=./desk\nCOPY ${DESK_DIR} /usr/share/nginx/html\nEXPOSE 80\nCMD ["nginx", "-g", "daemon off;"]',
  ],
  Go: [
    "go",
    'package desk\n\nimport "strings"\n\n// Task is one row of the plan.\ntype Task struct {\n\tLabel string\n\tDone  bool\n}\n\nfunc Open(tasks []Task) (labels []string) {\n\tfor _, task := range tasks {\n\t\tif !task.Done {\n\t\t\tlabels = append(labels, strings.TrimSpace(task.Label))\n\t\t}\n\t}\n\treturn labels\n}',
  ],
  Graphql: [
    "graphql",
    "# Every open task in one lane.\nquery OpenTasks($lane: ID!, $first: Int = 20) {\n  lane(id: $lane) {\n    label\n    tasks(first: $first, state: OPEN) {\n      id\n      label\n      needs { id }\n    }\n  }\n}",
  ],
  Ini: [
    "toml",
    '# Desk settings\ntitle = "Studio notes"\ncolumns = 4\n\n[menu]\nsearchable = true\nstorage-key = "studio"\n\n[[pages]]\nlabel = "Overview"\nurl = "index.html"',
  ],
  Java: [
    "java",
    "package com.canonical.desk;\n\nimport java.util.List;\n\n/** One row of the plan. */\npublic record Task(String label, boolean done) {\n  public static long open(List<Task> tasks) {\n    return tasks.stream().filter(task -> !task.done()).count();\n  }\n}",
  ],
  Javascript: [
    "javascript",
    '// Supply the menu\'s own data.\nconst menu = document.getElementById("navigation");\nmenu.base = new URL(".", document.currentScript.src).href;\nmenu.items = [\n  { label: "Overview", url: "index.html", icon: "favicon.svg" },\n  { label: "Research", url: "research.html" },\n];\nexport default async function find(query, { signal } = {}) {\n  const response = await fetch(`search?q=${encodeURIComponent(query)}`, { signal });\n  return response.ok ? response.json() : null;\n}',
  ],
  Json: [
    "json",
    '{\n  "name": "@canonical/lit-desk",\n  "version": "0.52.0",\n  "sideEffects": true,\n  "files": ["dist"],\n  "dependencies": { "lit": "^3.3.2" },\n  "private": null\n}',
  ],
  Markdown: [
    "markdown",
    "# Studio notes\n\nStart with **HTML**. Use a component for an interaction that _deserves_ one.\n\n- [Menu](src/lib/Menu/README.md)\n- `desk-outline` follows the headings\n\n> Every desk can open from disk.",
  ],
  Python: [
    "python",
    'import json\nfrom dataclasses import dataclass\n\n\n@dataclass\nclass Frame:\n    """One drawn view."""\n    width: int = 360\n\n    def area(self, height: int) -> int:\n        return self.width * height  # pixels\n\n\nprint(json.dumps({"area": Frame().area(610), "ok": True}))',
  ],
  Ruby: [
    "ruby",
    '# One row of the plan.\nclass Task\n  attr_reader :label\n\n  def initialize(label, done: false)\n    @label = label\n    @done = done\n  end\n\n  def open? = !@done\nend\n\ntasks = [Task.new("Build"), Task.new("Test", done: true)]\nputs tasks.select(&:open?).map { |task| "#{task.label} is open" }',
  ],
  Rust: [
    "rust",
    "/// One row of the plan.\n#[derive(Debug, Clone)]\npub struct Task {\n    pub label: String,\n    pub done: bool,\n}\n\npub fn open(tasks: &[Task]) -> Vec<&str> {\n    tasks\n        .iter()\n        .filter(|task| !task.done)\n        .map(|task| task.label.as_str())\n        .collect()\n}",
  ],
  Shell: [
    "console",
    "$ bun run build\ndist/reading.js  70.24 kB\n$ ls dist/languages | wc -l\n21\n# sudo snap install chromium",
  ],
  Sql: [
    "sql",
    "-- One row per lane with open work.\nSELECT lane, count(*) AS open\nFROM tasks\nWHERE state <> 'done' AND period >= 3\nGROUP BY lane\nHAVING count(*) > 0\nORDER BY open DESC;",
  ],
  Typescript: [
    "typescript",
    '// Count the open tasks in one lane.\ninterface Task {\n  lane: string;\n  state: "open" | "done" | "dropped";\n}\n\nexport function open(tasks: readonly Task[], lane = "now"): number {\n  const closed = /^(done|dropped)$/;\n  return tasks.filter((task) => task.lane === lane && !closed.test(task.state))\n    .length;\n}',
  ],
  Xml: [
    "html",
    '<!doctype html>\n<!-- One classic script, no server -->\n<html lang="en">\n  <head>\n    <link rel="stylesheet" href="desk.css">\n    <script defer src="reading.js"></script>\n  </head>\n  <body>\n    <desk-menu id="navigation" searchable>\n      <a href="index.html">Overview &amp; scope</a>\n    </desk-menu>\n  </body>\n</html>',
  ],
  Yaml: [
    "yaml",
    '# The published tree of one component\nnode:\n  uri: apps.component.desk_outline\n  edges:\n    - node: { role: navigation }\n      relation: { cardinality: "0..1" }\n    - node: { role: item link }\n      relation: { cardinality: "0..*" }\nstrict: true',
  ],
};
const story = (key: string, name?: string): Story => ({
  name,
  args: { language: samples[key][0], code: samples[key][1] },
  render: ({ language, code }) =>
    html`<desk-code-snippet language=${language} .code=${code}></desk-code-snippet>`,
});

/** Every grammar on one page. Each is requested the first time a snippet names it. Compare both colour schemes. */
export const Languages: Story = {
  render: () =>
    html`<div style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,32rem),1fr))">${Object.values(samples).map(([language, code]) => html`<desk-code-snippet language=${language} .code=${code}></desk-code-snippet>`)}</div>`,
};

export const Bash: Story = story("Bash");
export const C: Story = story("C");
export const Cpp: Story = story("Cpp", "C++");
export const Css: Story = story("Css", "CSS");
export const Diff: Story = story("Diff");
export const Dockerfile: Story = story("Dockerfile");
export const Go: Story = story("Go");
export const Graphql: Story = story("Graphql", "GraphQL");
export const Ini: Story = story("Ini", "TOML and INI");
export const Java: Story = story("Java");
export const Javascript: Story = story("Javascript", "JavaScript");
export const Json: Story = story("Json", "JSON");
export const Markdown: Story = story("Markdown");
export const Python: Story = story("Python");
export const Ruby: Story = story("Ruby");
export const Rust: Story = story("Rust");
export const Shell: Story = story("Shell", "Console session");
export const Sql: Story = story("Sql", "SQL");
export const Typescript: Story = story("Typescript", "TypeScript");
export const Xml: Story = story("Xml", "HTML and XML");
export const Yaml: Story = story("Yaml", "YAML");
