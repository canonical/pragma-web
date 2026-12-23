import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { componentReleases, instrument } from "./portfolios.example.js";
import "./PlanChart.js";
import computeStripRoom from "./computeStripRoom.js";
import { api, build, buildWithApi, spec } from "./graphs.example.js";
import { composePlan, enter, expand } from "./graphs.js";
import layout from "./layout.js";
import { analysePlan, tasksFromTable } from "./plan.js";
import type { PlanTask } from "./types.js";

const tasks: PlanTask[] = [
  { id: "A", label: "Agree", band: "Design", kind: "decision", state: "done" },
  {
    id: "B",
    label: "Prototype",
    band: "Design",
    kind: "design",
    needs: ["A"],
    state: "doing",
  },
  { id: "C", label: "Show the flow", band: "Product", needs: ["B"] },
  {
    id: "D",
    label: "Publish notes",
    band: "Product",
    kind: "docs",
    needs: ["B"],
    duration: 4,
  },
  {
    id: "E",
    label: "Launch",
    band: "Release",
    kind: "infra",
    needs: ["C", "D"],
  },
];

describe("dependency model", () => {
  it("finds the weighted remaining path and counts a downstream join once", () => {
    const { graph } = analysePlan([...tasks].reverse());
    expect([...(graph?.critical ?? [])]).toEqual(["B", "D", "E"]);
    expect(graph?.total).toBe(6);
    expect(graph?.impact.get("B")?.size).toBe(3);
    const task = graph?.byId.get("E");
    if (!task) throw new Error("Missing launch task");
    expect(graph?.progress(task)).toBe("waiting");
    expect(tasks[2]).not.toHaveProperty("state");
  });
  it("relayouts from the visible subset without disconnecting unfinished tasks", () => {
    const { graph, tasks: rows } = analysePlan(tasks);
    if (!graph) throw new Error("Missing graph");
    const all = layout(graph, rows);
    const folded = layout(graph, rows.slice(1));
    expect(folded.width).toBeLessThan(all.width);
    expect(folded.links).toHaveLength(4);
    for (const node of folded.nodes.values()) {
      for (const other of folded.nodes.values()) {
        if (node.task.id !== other.task.id)
          expect(node.x !== other.x || node.y !== other.y).toBeTruthy();
      }
    }
  });
  it("diagnoses missing IDs, duplicate nodes, cycles and invalid durations separately", () => {
    expect(analysePlan([tasks[2]]).issues.join()).toContain("missing task B");
    expect(analysePlan([tasks[0], tasks[0]]).issues.join()).toContain(
      "Duplicate",
    );
    expect(
      analysePlan([{ ...tasks[0], needs: ["A"] }]).issues.join(),
    ).toContain("cycle");
    expect(
      analysePlan([{ ...tasks[0], duration: -2 }]).issues.join(),
    ).toContain("positive");
  });
  it("does not mark unfamiliar states ready", () => {
    const root = document.createElement("table");
    root.innerHTML =
      '<tr id="Q" data-needs=""><td class="s">Awaiting a review</td></tr>';
    expect(tasksFromTable(root)[0].state).toBe("unknown");
  });
});

describe("desk-plan-chart", () => {
  afterEach(() => {
    document.body.replaceChildren();
    location.hash = "";
    vi.unstubAllGlobals();
  });
  async function mount(input?: PlanTask[]) {
    const chart = document.createElement("desk-plan-chart");
    chart.tasks = input;
    document.body.append(chart);
    await chart.updateComplete;
    return chart;
  }
  it("folds a branch without losing the selection, nested folds or other views", async () => {
    const chart = await mount(
      tasks.map((task, i) => ({
        ...task,
        groups: ["Apps", i < 2 ? "Reader" : "Editor"],
        period: i < 2 ? "0.1" : "0.2",
      })),
    );
    chart.byPeriod = true;
    chart.selected = "C";
    await chart.updateComplete;
    const root = chart.shadowRoot;
    if (!root) throw new Error("Missing chart");
    const fold = async (label: string) => {
      const button = root.querySelector<HTMLButtonElement>(
        '.section [aria-label="' + label + '"]',
      );
      if (!button) throw new Error("Missing group " + label);
      button.click();
      await chart.updateComplete;
      return button.getAttribute("aria-expanded");
    };
    expect(await fold("Apps / Reader")).toBe("false");
    expect(root.querySelectorAll(".node")).toHaveLength(3);
    expect(root.querySelectorAll(".edge")).toHaveLength(2);
    expect(root.querySelectorAll(".period")).toHaveLength(2);
    expect(root.querySelector("aside")?.textContent).toContain("Waiting");
    const canvas = root.querySelector<HTMLElement>(".canvas");
    const viewport = root.querySelector<HTMLElement>(".viewport");
    if (!canvas || !viewport) throw new Error("Missing viewport");
    // All that remains is one heading and the two half-viewport panning margins.
    Object.defineProperty(viewport, "clientHeight", { value: 30 });
    Object.defineProperties(canvas, {
      clientHeight: { value: 30 },
      scrollHeight: { value: 60 },
    });
    canvas.scrollTop = 30;
    expect(await fold("Apps")).toBe("false");
    expect(canvas.scrollTop).toBe(15);
    expect(root.querySelectorAll(".node")).toHaveLength(0);
    expect(root.querySelectorAll(".section")).toHaveLength(1);
    expect(chart.selected).toBe("C");
    expect(await fold("Apps")).toBe("true");
    expect(root.querySelectorAll(".node")).toHaveLength(3);
    chart.view = "table";
    await chart.updateComplete;
    expect(root.querySelector("table")?.textContent).toContain(
      "Apps / Reader / Design",
    );
    chart.view = "graph";
    chart.selected = "B";
    await chart.updateComplete;
    expect(root.querySelectorAll(".node")).toHaveLength(5);
    expect(root.querySelectorAll(".edge")).toHaveLength(5);
    expect(
      root.querySelector('.node[aria-pressed="true"]')?.textContent,
    ).toContain("Prototype");
  });

  it("reads literal group names in a table and reports invalid task paths", () => {
    const table = document.createElement("table");
    table.innerHTML =
      '<tr id="A" data-needs="" data-band="Review"><td>Draft</td></tr>';
    const row = table.rows[0];
    row.dataset.groups = JSON.stringify(["One / Two", "Three"]);
    expect(tasksFromTable(table)[0].groups).toEqual(["One / Two", "Three"]);
    row.dataset.groups = "[";
    expect(tasksFromTable(table)[0].groups).toBeUndefined();
    expect(
      analysePlan([{ ...tasks[0], groups: [" "] }]).issues.join(),
    ).toContain("non-empty");
    expect(
      analysePlan([{ ...tasks[0], groups: JSON.parse('"x"') }]).issues.join(),
    ).toContain("string array");
  });

  it("hides completed work and its edges in place", async () => {
    const chart = await mount(
      tasks.map((task, i) => ({ ...task, period: i ? "0.2" : "0.1" })),
    );
    chart.byPeriod = true;
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    const node = root.querySelector<HTMLElement>('[title="Prototype"]')!;
    const before = node.style.cssText;
    const edges = root.querySelectorAll(".edge").length;
    chart.hideDone = true;
    await chart.updateComplete;
    expect(root.querySelectorAll(".period")).toHaveLength(2);
    expect(root.querySelectorAll(".edge")).toHaveLength(edges - 1);
    expect(node.style.cssText).toBe(before);
  });
  it("zooms the graph in place and resets to actual size", async () => {
    const chart = await mount(tasks);
    const root = chart.shadowRoot!;
    const range = root.querySelector<HTMLInputElement>(".zoom input")!;
    const node = root.querySelector(".node")!;
    const scale = () =>
      node
        .closest<HTMLElement>(".canvas")
        ?.style.getPropertyValue("--graph-zoom");
    range.value = "50";
    range.dispatchEvent(new Event("input"));
    expect(scale()).toBe("0.5");
    expect(range.getAttribute("aria-valuetext")).toBe("50%");
    root.querySelector<HTMLButtonElement>(".zoom button")!.click();
    expect(range.value).toBe("100");
    expect(scale()).toBe("1");
  });
  it("keeps the headings at their size and the lines on their tasks at every zoom", async () => {
    const chart = await mount(
      tasks.map((task, i) => ({
        ...task,
        groups: i < 4 ? ["Apps"] : undefined,
        period: i < 2 ? "0.1" : "0.2",
      })),
    );
    chart.byPeriod = true;
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    const range = root.querySelector<HTMLInputElement>(".zoom input")!;
    const node = root.querySelector<HTMLElement>('[title="Launch"]')!;
    const button = root.querySelector(".section button");
    const paths = () =>
      Array.from(root.querySelectorAll(".edge"), (p) => p.getAttribute("d"));
    const before = paths();
    // The group, then the lanes Design, Product and Release stand above it.
    expect(node.style.top).toContain("4 * var(--room");
    range.value = "25";
    range.dispatchEvent(new Event("input"));
    const small = paths();
    expect(small.every((d, i) => d !== before[i])).toBe(true);
    // The zoom redraws the lines in place. A later render agrees with it.
    expect(root.querySelector(".section button")).toBe(button);
    chart.requestUpdate();
    await chart.updateComplete;
    expect(paths()).toEqual(small);
    range.value = "175";
    range.dispatchEvent(new Event("input"));
    expect(paths()).toEqual(before);
    // happy-dom has no layout: the rule that undoes the zoom is all it can show.
    const styles = readFileSync(import.meta.dirname + "/styles.css", "utf8");
    for (const heading of [".section button", ".periods", ".band span"])
      expect(styles.replace(/\s+/g, " ")).toContain(
        heading + " { zoom: calc(1 / var(--zoom));",
      );
  });
  it("asks for every column of the grid it stands in", () => {
    // happy-dom has no layout: the declaration on the host is all it can show.
    const styles = readFileSync(import.meta.dirname + "/styles.css", "utf8");
    expect(styles.split(":host {")[1]?.split("}")[0]).toContain(
      "grid-column: 1 / -1;",
    );
  });
  it("shows the steps without renumbering them when a filter hides tasks", async () => {
    const chart = await mount(tasks.map((task) => ({ ...task, band: "Work" })));
    chart.view = "steps";
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    const read = (selector: string) =>
      Array.from(root.querySelectorAll(selector), (e) =>
        e.textContent?.trim().replace(/\s+/g, " "),
      );
    expect(read(".step-legend > div")).toEqual([
      "Step 1",
      "Step 2",
      "Step 3",
      "Step 4",
    ]);
    expect(read("li:nth-child(3) .card")).toEqual([
      "C Show the flow Waiting",
      "D Publish notes Waiting",
    ]);
    // One lane under the default name needs no heading.
    expect(root.querySelector(".step-band, .step-group")).toBeNull();
    expect(root.querySelector("ol")?.getAttribute("aria-label")).toBe("Steps");
    chart.hideDone = true;
    await chart.updateComplete;
    expect(read(".step-name")).toEqual(["Step 2", "Step 3", "Step 4"]);
    root.querySelector<HTMLElement>(".critical-toggle")?.click();
    await chart.updateComplete;
    expect(read(".card code")).toEqual(["B", "D", "E"]);
    expect(read(".step-name")).toEqual(["Step 2", "Step 3", "Step 4"]);
    root.querySelectorAll<HTMLElement>(".card")[1].click();
    await chart.updateComplete;
    expect(chart.selected).toBe("D");
    expect(root.querySelector("aside h3")?.textContent).toBe("Publish notes");
  });
  it("names the rows and periods of the steps as the graph does", async () => {
    const chart = await mount(
      tasks.map((task, i) => ({
        ...task,
        groups: i < 4 ? ["Apps", i < 2 ? "Reader" : "Editor"] : undefined,
        period: i < 2 ? "0.2" : i < 4 ? "0.10" : undefined,
      })),
    );
    const root = chart.shadowRoot!;
    const read = (selector: string) =>
      Array.from(root.querySelectorAll(selector), (e) =>
        e.textContent?.trim().replace(/\s+/g, " "),
      );
    const names = read(":is(.section, .band)");
    chart.view = "steps";
    chart.byPeriod = true;
    await chart.updateComplete;
    expect(read(":is(.step-group, .step-band)").sort()).toEqual(names.sort());
    expect(read(":is(.step-group, .step-band) strong")).toEqual([
      "Apps",
      "Reader",
      "Design",
      "Editor",
      "Product",
      "Release",
    ]);
    expect(read(".step-period")).toEqual([
      "0.2 · 2",
      "0.10 · 2",
      "Unscheduled · 1",
    ]);
    expect(read(".step-name")).toEqual([
      "0.2 · Step 1",
      "0.2 · Step 2",
      "0.10 · Step 1",
      "Unscheduled · Step 1",
    ]);
    const editor = root.querySelector<HTMLElement>(
      '.step-group [aria-label="Apps / Editor"]',
    );
    editor?.click();
    await chart.updateComplete;
    expect(editor?.getAttribute("aria-expanded")).toBe("false");
    expect(read(".card code")).toEqual(["A", "B", "E"]);
    // The fold is shared with the graph, and a selection opens it.
    chart.view = "graph";
    await chart.updateComplete;
    expect(root.querySelectorAll(".node")).toHaveLength(3);
    chart.view = "steps";
    chart.selected = "C";
    await chart.updateComplete;
    expect(read(".card code")).toEqual(["A", "B", "C", "D", "E"]);
  });
  it("counts the critical tasks of each period in the steps as the graph does", async () => {
    const chart = await mount(
      tasks.map((task, i) => ({ ...task, period: i < 2 ? "0.1" : "0.2" })),
    );
    chart.byPeriod = true;
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    const read = (selector: string) =>
      Array.from(root.querySelectorAll(selector), (e) =>
        e.textContent?.trim().replace(/\s+/g, " "),
      );
    root.querySelector<HTMLElement>(".critical-toggle")?.click();
    await chart.updateComplete;
    const totals = read(".period");
    expect(totals).toEqual(["0.1 · 1", "0.2 · 2"]);
    chart.view = "steps";
    await chart.updateComplete;
    expect(read(".card code")).toEqual(["B", "D", "E"]);
    expect(read(".step-period")).toEqual(totals);
    expect(read(".step-band")).toEqual([
      "Design · 1",
      "Product · 1",
      "Release · 1",
    ]);
    // Hiding done work never changes a total.
    root.querySelector<HTMLElement>(".critical-toggle")?.click();
    chart.hideDone = true;
    await chart.updateComplete;
    expect(read(".step-period")).toEqual(["0.1 · 2", "0.2 · 3"]);
  });
  it("folds the steps when the canvas is too narrow for them, and unfolds them again", async () => {
    let report: (entries: { target: Element }[]) => void = () => {};
    const observe = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: typeof report) {
          report = callback;
        }
        observe = observe;
        disconnect() {}
      },
    );
    const chart = await mount(tasks);
    chart.view = "steps";
    await chart.updateComplete;
    const canvas = chart.shadowRoot!.querySelector<HTMLElement>(".canvas")!;
    const setWidth = (value: number) =>
      Object.defineProperty(canvas, "clientWidth", {
        configurable: true,
        value,
      });
    expect(observe).toHaveBeenLastCalledWith(canvas);
    // Four steps need 100 pixels each.
    setWidth(400);
    chart.requestUpdate();
    await chart.updateComplete;
    expect(canvas.classList.contains("folded")).toBe(false);
    setWidth(399);
    report([{ target: canvas }]);
    expect(canvas.classList.contains("folded")).toBe(true);
    setWidth(400);
    report([{ target: canvas }]);
    expect(canvas.classList.contains("folded")).toBe(false);
    setWidth(399);
    chart.requestUpdate();
    await chart.updateComplete;
    expect(canvas.classList.contains("folded")).toBe(true);
    // Fewer steps need less room: hiding the done task leaves three.
    chart.hideDone = true;
    await chart.updateComplete;
    expect(canvas.classList.contains("folded")).toBe(false);
  });
  it("folds the steps at each render where nothing reports a resize", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const chart = await mount(tasks);
    chart.view = "steps";
    await chart.updateComplete;
    const canvas = chart.shadowRoot!.querySelector<HTMLElement>(".canvas")!;
    // happy-dom has no layout, so the canvas is 0 wide.
    expect(canvas.classList.contains("folded")).toBe(true);
    Object.defineProperty(canvas, "clientWidth", { value: 400 });
    chart.requestUpdate();
    await chart.updateComplete;
    expect(canvas.classList.contains("folded")).toBe(false);
  });
  it("keeps the hidden names of the steps inside the canvas", () => {
    // happy-dom has no layout: the rules that place the names are all it can show.
    const styles = readFileSync(
      import.meta.dirname + "/styles.css",
      "utf8",
    ).replace(/\s+/g, " ");
    const rule = (selector: string) =>
      styles.split(" " + selector + " {")[1]?.split("}")[0];
    expect(rule(".canvas:not(.folded) .step-name")).toContain(
      "position: absolute;",
    );
    // An absolute name is placed by its step. Without it the page would scroll.
    expect(rule(".steps li")).toContain("position: relative;");
  });
  it("keeps the selection while the inspector is closed and combines toggles", async () => {
    const chart = await mount(
      tasks.map((task, i) => ({ ...task, period: i < 2 ? "0.1" : "0.2" })),
    );
    const root = chart.shadowRoot!;
    async function click(selector: string) {
      root.querySelector<HTMLButtonElement>(selector)!.click();
      await chart.updateComplete;
    }
    await click(".inspector-toggle");
    expect(root.querySelector("aside")).toBeNull();
    await click('[title="Publish notes"]');
    for (const selector of [
      ".hide-done",
      ".critical-toggle",
      ".period-toggle",
      ".inspector-toggle",
    ]) {
      await click(selector);
      expect(root.querySelector(selector)?.getAttribute("aria-pressed")).toBe(
        "true",
      );
    }
    expect(root.querySelectorAll(".node")).toHaveLength(3);
    expect(root.querySelectorAll(".period")).toHaveLength(2);
    expect(root.querySelector("aside h3")?.textContent).toBe("Publish notes");
  });
  it("orders releases, preserves dependencies and places unscheduled tasks last", () => {
    for (const [values, expected] of [
      [
        ["0.10", "0.2", "0.2"],
        ["0.2", "0.10", "Unscheduled"],
      ],
      [
        ["Spring", "Autumn", "Autumn"],
        ["Spring", "Autumn", "Unscheduled"],
      ],
    ]) {
      const plan = analysePlan(
        tasks.map((t, i) => ({ ...t, period: values[i] })),
      );
      const diagram = layout(plan.graph!, plan.tasks, true);
      expect(diagram.groups.map((g) => g.period)).toEqual(expected);
      expect(diagram.nodes.get("C")!.x).toBeGreaterThan(
        diagram.nodes.get("B")!.x,
      );
      expect(diagram.links).toHaveLength(5);
    }
  });
  it("recovers from invalid JSON and shows criteria without changing progress", async () => {
    const script = document.createElement("script");
    script.type = "application/json";
    script.id = "records";
    document.body.append(script);
    const chart = await mount();
    chart.source = "records";
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      "Invalid plan JSON",
    );
    async function set(value: unknown) {
      script.textContent = JSON.stringify(value);
      await new Promise((resolve) => setTimeout(resolve, 10));
      await chart.updateComplete;
    }
    for (const bad of [
      {},
      null,
      [null],
      [{ id: "A", label: "Build", needs: "B" }],
      [{ id: "A", label: "Build", acceptanceCriteria: [1] }],
    ]) {
      await set(bad);
      expect(root.querySelector('[role="alert"]')).toBeTruthy();
    }
    await set([
      {
        id: "A",
        label: "Build",
        acceptanceCriteria: ["Open offline", "Allow keyboard navigation"],
      },
    ]);
    expect(root.querySelectorAll(".criteria li")).toHaveLength(2);
    expect(root.querySelector(".node")?.textContent).toContain("Ready");
    chart.tasks = tasks;
    await chart.updateComplete;
    expect(root.querySelectorAll(".node")).toHaveLength(tasks.length);
  });
  it("shows a review alongside the source and rejects unsafe protocols", async () => {
    const task = {
      id: "R",
      label: "Review",
      href: "#R",
      pullRequest: "https://github.com/canonical/pragma-web/pull/1927",
    };
    const chart = await mount([task]);
    const root = chart.shadowRoot!;
    expect(root.querySelector("a.pull-request")?.textContent).toBe(
      "canonical/pragma-web#1927",
    );
    expect(root.querySelector('a[href="#R"]')).toBeTruthy();
    chart.tasks = [{ ...task, pullRequest: "javascript:alert(1)" }];
    await chart.updateComplete;
    expect(root.querySelector("a.pull-request")).toBeNull();
  });
  it("extracts criteria once from source markup", () => {
    const table = document.createElement("table");
    table.innerHTML =
      '<tr id="A" data-needs=""><td>Build<a data-pr href="https://example.org/pull/7">PR #7</a><ul data-criteria><li>Opens offline</li></ul></td></tr>';
    const [task] = tasksFromTable(table);
    expect(task.pullRequest).toBe("https://example.org/pull/7");
    expect(task.description).not.toContain("PR #7");
    expect(task.acceptanceCriteria).toEqual(["Opens offline"]);
    expect(task.description).not.toContain("Opens offline");
  });
  it("shares one selected task across graph, priorities, and table", async () => {
    const chart = await mount(tasks);
    const root = chart.shadowRoot;
    root?.querySelector<HTMLButtonElement>('[title="Publish notes"]')?.click();
    await chart.updateComplete;
    expect(chart.selected).toBe("D");
    for (const view of ["steps", "now", "table", "graph"] as const) {
      chart.view = view;
      await chart.updateComplete;
      expect(root?.querySelector("aside h3")?.textContent).toBe(
        "Publish notes",
      );
      expect(
        root?.querySelector('.canvas [aria-pressed="true"]')?.textContent,
      ).toContain("Publish notes");
    }
  });
  it("keeps an explicit in-progress state when kind defaults change", async () => {
    const chart = await mount(tasks);
    chart.kinds = {
      design: { label: "Research", symbol: "R" },
      docs: { label: "Writing", symbol: "¶" },
    };
    await chart.updateComplete;
    const root = chart.shadowRoot;
    expect(root?.querySelector('[title="Prototype"]')?.textContent).toContain(
      "Research",
    );
    expect(root?.querySelector('[title="Prototype"]')?.textContent).toContain(
      "In progress",
    );
    expect(root?.querySelector('[title="Launch"]')?.textContent).toContain(
      "Infrastructure",
    );
    expect(
      root?.querySelector('[title="Publish notes"]')?.textContent,
    ).toContain("Writing");
  });
  it("opens shared links, including folded tasks, without replacing source anchors", async () => {
    location.hash = "#alpha/A";
    const chart = document.createElement("desk-plan-chart");
    chart.id = "alpha";
    chart.hideDone = true;
    chart.tasks = tasks;
    document.body.append(chart);
    await chart.updateComplete;
    expect(chart.selected).toBe("A");
    expect(chart.hideDone).toBe(false);
    chart.shadowRoot
      ?.querySelector<HTMLButtonElement>('[title="Launch"]')
      ?.click();
    expect(location.hash).toBe("#alpha/E");
    location.hash = "#B";
    window.dispatchEvent(new Event("hashchange"));
    expect(chart.selected).toBe("E");
  });
  it("recalculates after table edits and never modifies the source rows", async () => {
    const table = document.createElement("table");
    table.id = "rungs";
    table.innerHTML =
      '<tr id="B1" data-needs="" data-label="Build"><td class="s">Under way</td></tr>';
    document.body.append(table);
    const chart = await mount();
    chart.source = "rungs";
    await chart.updateComplete;
    expect(chart.shadowRoot?.querySelector(".node")?.textContent).toContain(
      "In progress",
    );
    chart.byPeriod = true;
    for (const [field, value] of [
      ["release", "0.1"],
      ["period", "0.2"],
    ]) {
      table.rows[0].dataset[field] = value;
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(
        chart.shadowRoot?.querySelector(".period strong")?.textContent,
      ).toBe(value);
    }
    table.rows[0].cells[0].textContent = "Done";
    await new Promise((resolve) => setTimeout(resolve, 10));
    await chart.updateComplete;
    expect(chart.shadowRoot?.querySelector(".node")?.textContent).toContain(
      "Done",
    );
    expect(table.rows.length).toBe(1);
    expect(table.rows[0].id).toBe("B1");
  });
  it("keeps invalid records readable and provides an empty-data fallback", async () => {
    const chart = await mount([tasks[4]]);
    expect(
      chart.shadowRoot?.querySelector('[role="alert"]')?.textContent,
    ).toContain("missing");
    expect(chart.shadowRoot?.querySelector("table")?.textContent).toContain(
      "Launch",
    );
    chart.tasks = [];
    chart.textContent = "A written alternative";
    await chart.updateComplete;
    expect(chart.shadowRoot?.querySelector("slot")).toBeTruthy();
    expect(chart.textContent).toBe("A written alternative");
  });
});
it("observes a late and replaced source inside the same shadow root", async () => {
  const holder = document.createElement("div");
  document.body.append(holder);
  const root = holder.attachShadow({ mode: "open" });
  const chart = document.createElement("desk-plan-chart");
  chart.source = "tasks";
  root.append(chart);
  await chart.updateComplete;
  const table = document.createElement("table");
  table.id = "tasks";
  table.innerHTML =
    '<tbody><tr id="a" data-needs=""><td><strong>First</strong></td></tr></tbody>';
  root.append(table);
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(chart.shadowRoot?.querySelector(".node")?.textContent).toContain(
    "First",
  );
  const replacement = table.cloneNode(true) as HTMLTableElement;
  replacement.querySelector("strong")!.textContent = "Second";
  table.replaceWith(replacement);
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(chart.shadowRoot?.querySelector(".node")?.textContent).toContain(
    "Second",
  );
  holder.remove();
});
it("reveals the same selected prerequisite after hiding completed tasks", async () => {
  const chart = document.createElement("desk-plan-chart");
  chart.tasks = tasks;
  chart.selected = "A";
  document.body.append(chart);
  await chart.updateComplete;
  chart.hideDone = true;
  await chart.updateComplete;
  const link =
    chart.shadowRoot?.querySelector<HTMLButtonElement>("aside li button");
  expect(link?.textContent).toContain("Agree");
  link?.click();
  await chart.updateComplete;
  expect(chart.hideDone).toBe(false);
  expect(chart.shadowRoot?.querySelector("aside")?.textContent).toContain(
    "Agree",
  );
  chart.remove();
});
it("keeps every dependency in both large plans across layouts", () => {
  for (const tasks of [instrument(), componentReleases()]) {
    const plan = analysePlan(tasks);
    expect(plan.issues).toEqual([]);
    expect(plan.tasks.length).toBeGreaterThanOrEqual(100);
    for (const grouped of [true, false]) {
      const diagram = layout(plan.graph!, plan.tasks, grouped);
      expect(diagram.nodes.size).toBe(tasks.length);
      expect(diagram.links).toHaveLength(
        plan.tasks.reduce((n, t) => n + t.needs.length, 0),
      );
    }
  }
});

it("keeps task buttons stable when regrouping and filtering large plans", async () => {
  const chart = document.createElement("desk-plan-chart");
  chart.tasks = componentReleases();
  document.body.append(chart);
  try {
    await chart.updateComplete;
    const root = chart.shadowRoot!;
    const first = root.querySelector<HTMLButtonElement>(".node")!;
    expect(root.querySelectorAll(".node")).toHaveLength(255);
    chart.hideDone = true;
    await chart.updateComplete;
    expect(first.hidden).toBe(true);
    expect(root.querySelectorAll(".node")).toHaveLength(149);
    chart.hideDone = false;
    chart.byPeriod = true;
    await chart.updateComplete;
    expect(first.hidden).toBe(false);
    expect(root.querySelector(".node")).toBe(first);
    expect(root.querySelectorAll(".period")).toHaveLength(3);
  } finally {
    chart.remove();
  }
});

describe("graphs", () => {
  it("composes graphs into one graph with ids written graph:id", () => {
    const { graph, issues } = analysePlan(
      composePlan({ compose: [spec, build] }),
    );
    expect(issues).toEqual([]);
    expect(graph?.byId.get("build:B2")?.needs).toEqual(["build:B1", "spec:S3"]);
    expect(graph?.byId.get("build:B5")?.band).toBe("Build");
    expect(graph?.byId.size).toBe(9);
  });
  it("merges shared paths across files and separates same-named bands, even across a fold", () => {
    const input = composePlan({
      compose: [
        {
          graph: "a",
          title: "First",
          bands: [
            {
              groups: ["One", "Two"],
              name: "Build",
              nodes: [{ id: "A", label: "Start" }],
            },
            {
              groups: ["One / Two"],
              name: "Build",
              nodes: [{ id: "B", label: "Finish", needs: ["b:C"] }],
            },
          ],
        },
        {
          graph: "b",
          title: "Second",
          bands: [
            {
              groups: ["One", "Two"],
              name: "Build",
              nodes: [{ id: "C", label: "Continue", needs: ["a:A"] }],
            },
            {
              groups: ["One"],
              name: "Two",
              nodes: [{ id: "D", label: "Independent" }],
            },
            { name: "One", nodes: [{ id: "E", label: "Ungrouped" }] },
          ],
        },
      ],
    });
    const { graph, tasks } = analysePlan(input);
    if (!graph) throw new Error("Missing graph");
    const full = layout(graph, tasks);
    expect(full.sections.map((s) => s.count)).toEqual([3, 2, 1]);
    expect(full.lanes.map((lane) => lane.tasks.map((t) => t.id))).toEqual([
      ["a:A", "b:C"],
      ["b:D"],
      ["a:B"],
      ["b:E"],
    ]);
    const folded = layout(graph, tasks, false, new Set([full.sections[0].key]));
    expect(folded.sections.map((s) => s.count)).toEqual([3, 1]);
    expect(folded.nodes.get("a:B")?.level).toBe(2);
    expect(folded.nodes.has("b:C")).toBe(false);
    expect(folded.links).toHaveLength(0);
    expect(folded.height).toBeLessThan(full.height);
  });

  it("can close an expanded graph even when its grouped band has a different title", async () => {
    const chart = document.createElement("desk-plan-chart");
    chart.manifest = {
      compose: [
        {
          graph: "app",
          title: "Application",
          bands: [
            {
              groups: ["Client"],
              name: "Build",
              nodes: [{ id: "api", label: "Service", kind: "graph" }],
            },
          ],
        },
      ],
      link: {
        api: {
          graph: "api",
          title: "Service",
          bands: [
            {
              groups: ["Server"],
              name: "Build",
              nodes: [{ id: "A", label: "Read" }],
            },
          ],
        },
      },
    };
    document.body.append(chart);
    await chart.updateComplete;
    const root = chart.shadowRoot;
    if (!root) throw new Error("Missing chart");
    expect(root.querySelector(".section")?.textContent).toContain("Client");
    root.querySelector<HTMLElement>(".expand")?.click();
    await chart.updateComplete;
    expect(root.querySelector(".section")?.textContent).toContain("Server");
    root.querySelector<HTMLElement>(".collapse")?.click();
    await chart.updateComplete;
    expect(root.querySelector(".section")?.textContent).toContain("Client");
    chart.remove();
  });

  it("draws a linked graph as one node and resolves needs on it and inside it", () => {
    const manifest = {
      compose: [
        spec,
        buildWithApi(["B3"], ["B6", "Store", "api"], ["B7", "Ship", "api:A4"]),
      ],
      link: { api },
    };
    const { graph, issues } = analysePlan(composePlan(manifest));
    expect(issues).toEqual([]);
    const node = graph?.byId.get("api");
    expect(node?.kind).toBe("graph");
    expect(node?.state).toBe("doing");
    expect(node?.href).toBe("#api");
    expect(node?.needs).toEqual(["build:B3"]);
    expect(node?.description).toBe(
      "2 of 4 done · kept by the platform team · Left at A4 for build:B7",
    );
    expect(graph?.byId.get("build:B6")?.needs).toEqual(["api"]);
    expect(graph?.byId.get("build:B7")?.needs).toEqual(["api"]);
    expect(
      Array.from(graph?.byId.keys() ?? []).some((id) => id.startsWith("api:")),
    ).toBe(false);
  });
  it("draws a graph joined at several points like any other", () => {
    const { graph, issues } = analysePlan(
      composePlan({
        compose: [
          spec,
          buildWithApi(
            ["B2", "B3"],
            ["B6", "Read", "api:A2"],
            ["B7", "Ship", "api:A4"],
          ),
        ],
        link: { api },
      }),
    );
    expect(issues).toEqual([]);
    expect(graph).toBeDefined();
    expect(graph?.byId.get("api")?.needs).toEqual(["build:B2", "build:B3"]);
    expect(graph?.byId.get("api")?.description).toContain("Left at A2");
    expect(graph?.byId.get("api")?.description).toContain("Left at A4");
  });
  it("reads held as waiting on the owner, not as set aside", () => {
    const { graph } = analysePlan([
      { id: "A", label: "Choose", state: "held" as never },
      { id: "B", label: "Park", state: "set aside" as never },
    ]);
    expect(graph?.byId.get("A")?.state).toBe("owner");
    expect(graph?.byId.get("B")?.state).toBe("apart");
  });
  it("keeps the missing-task issue for a need that resolves nowhere", () => {
    const { graph, issues } = analysePlan(
      composePlan({
        compose: [spec, buildWithApi(["B3"], ["B6", "Publish", "docs:D2"])],
        link: { api },
      }),
    );
    expect(graph).toBeUndefined();
    expect(issues).toEqual(["build:B6 needs missing task docs:D2."]);
  });
  it("reads a manifest from a data block and a graph row from a table", async () => {
    const data = document.createElement("script");
    data.type = "application/json";
    data.id = "plan-data";
    data.textContent = JSON.stringify({ compose: [spec, build] });
    const chart = document.createElement("desk-plan-chart");
    chart.source = "plan-data";
    document.body.append(data, chart);
    await chart.updateComplete;
    expect(chart.shadowRoot?.querySelectorAll(".node")).toHaveLength(9);
    chart.manifest = {
      compose: [spec, buildWithApi(["B2", "B3"], ["B6", "Ship", "api:A4"])],
      link: { api },
    };
    await chart.updateComplete;
    expect(
      chart.shadowRoot?.querySelector(".warnings, [role=alert]"),
    ).toBeNull();
    expect(chart.shadowRoot?.querySelectorAll(".node").length).toBeGreaterThan(
      5,
    );
    const table = document.createElement("table");
    table.innerHTML =
      '<tr id="api" data-needs="" data-kind="graph"><td><strong>API</strong></td></tr><tr id="B7" data-needs="api:A4"><td><strong>Ship</strong></td></tr>';
    const { graph, issues } = analysePlan(tasksFromTable(table));
    expect(issues).toEqual([]);
    expect(graph?.byId.get("B7")?.needs).toEqual(["api"]);
    data.remove();
    chart.remove();
  });
  it("steps through a linked graph's node into its graph, and back", async () => {
    const chart = document.createElement("desk-plan-chart");
    chart.manifest = {
      title: "Build",
      compose: [
        spec,
        buildWithApi(["B3"], ["B6", "Store", "api"], ["B7", "Ship", "api:A4"]),
      ],
      link: { api },
    };
    document.body.append(chart);
    await chart.updateComplete;
    const ids = () =>
      Array.from(
        chart.shadowRoot?.querySelectorAll(".node code") ?? [],
        (code) => code.textContent?.trim(),
      );
    const door = chart.shadowRoot?.querySelector<HTMLElement>(
      '.node[data-kind="graph"]',
    );
    expect(door?.textContent).toContain("2 of 4");
    expect(ids()).toContain("build:B7");
    door?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await chart.updateComplete;
    // Inside, the linked graph is drawn step by step. No step of it names another graph, so no doorway is drawn.
    expect(ids()).toEqual(["api:A1", "api:A2", "api:A3", "api:A4"]);
    const back = chart.shadowRoot?.querySelector<HTMLElement>(".back");
    expect(back?.textContent).toContain("Plan");
    back?.click();
    await chart.updateComplete;
    expect(ids()).toContain("build:B7");
    expect(ids()).toContain("api");
    chart.selected = "api";
    await chart.updateComplete;
    chart.shadowRoot?.querySelector<HTMLElement>(".open-graph")?.click();
    await chart.updateComplete;
    expect(ids()).toHaveLength(4);
    chart.remove();
  });
  it("draws the graphs a step names as doorways when inside a linked graph", () => {
    const inside = enter({ compose: [spec, build], link: { api } }, "build");
    expect(inside.title).toBe("Build");
    const { graph, issues } = analysePlan(composePlan(inside, true));
    expect(issues).toEqual([]);
    // The build names steps of the specification, which is a doorway here. The API is not named, so it is left out.
    expect(graph?.byId.get("spec")?.kind).toBe("graph");
    expect(graph?.byId.has("api")).toBe(false);
    expect(graph?.byId.get("build:B2")?.needs).toEqual(["build:B1", "spec"]);
  });
  it("expands a linked graph in place and collapses it back to one node", async () => {
    const manifest = {
      compose: [
        spec,
        buildWithApi(["B3"], ["B6", "Store", "api"], ["B7", "Ship", "api:A4"]),
      ],
      link: { api },
    };
    const open = analysePlan(composePlan(expand(manifest, ["api"])));
    expect(open.issues).toEqual([]);
    // What the node needed, the graph's first step needs. What waited on the whole graph waits on its last step.
    expect(open.graph?.byId.has("api")).toBe(false);
    expect(open.graph?.byId.get("api:A1")?.needs).toEqual(["build:B3"]);
    expect(open.graph?.byId.get("build:B6")?.needs).toEqual(["api:A4"]);
    expect(open.graph?.byId.get("build:B7")?.needs).toEqual(["api:A4"]);
    expect(expand(expand(manifest, ["api"]), []).link).toEqual({});
    expect(composePlan(expand(manifest, []))).toEqual(composePlan(manifest));

    const chart = document.createElement("desk-plan-chart");
    chart.manifest = manifest;
    document.body.append(chart);
    await chart.updateComplete;
    const count = () => chart.shadowRoot?.querySelectorAll(".node").length;
    const before = count();
    chart.shadowRoot?.querySelector<HTMLElement>(".expand")?.click();
    await chart.updateComplete;
    expect(count()).toBe((before ?? 0) + 3);
    expect(chart.shadowRoot?.querySelector(".expand")).toBeNull();
    chart.shadowRoot?.querySelector<HTMLElement>(".collapse")?.click();
    await chart.updateComplete;
    expect(count()).toBe(before);
    expect(chart.shadowRoot?.querySelector(".collapse")).toBeNull();
    chart.remove();
  });
});

describe("layout", () => {
  const many = (count: number): PlanTask[] => [
    { id: "A", label: "Start" },
    ...Array.from({ length: count }, (_, i) => ({
      id: "B" + i,
      label: "Branch " + i,
      needs: ["A"],
    })),
    { id: "C", label: "End", needs: ["B0", "B" + (count - 1)] },
  ];
  it("sets a tall pile of one step in two columns and moves later steps along", () => {
    const { graph, tasks } = analysePlan(many(5));
    if (!graph) throw new Error("No graph");
    const { nodes, height } = layout(graph, tasks);
    const xs = [
      ...new Set(tasks.slice(1, 6).map((t) => nodes.get(t.id)?.x ?? 0)),
    ].sort((a, b) => a - b);
    expect(xs).toHaveLength(2);
    expect(xs[1] - xs[0]).toBe(196 + 24);
    // Three rows in place of five, half a row for the bricks, and the channel under the lane.
    expect(height).toBe(30 + 3 * 72 + 36 + 20);
    // The first column sits half a row below the second, like bricks.
    const ys = (x: number) =>
      tasks
        .slice(1, 6)
        .map((t) => nodes.get(t.id))
        .filter((node) => node?.x === x)
        .map((node) => (node?.y ?? 0) - 30)
        .sort((a, b) => a - b);
    expect(ys(xs[0]).every((y) => y % 72 === 36)).toBe(true);
    expect(ys(xs[1]).every((y) => y % 72 === 0)).toBe(true);
    expect(nodes.get("C")?.x).toBeGreaterThan(xs[1] + 196);
    const short = analysePlan(many(2));
    if (!short.graph) throw new Error("No graph");
    const flat = layout(short.graph, short.tasks);
    expect(
      new Set(short.tasks.slice(1, 3).map((t) => flat.nodes.get(t.id)?.x)).size,
    ).toBe(1);
  });
  it("keeps every line on the middle of its task at every zoom", () => {
    const { graph, tasks: rows } = analysePlan(tasks);
    if (!graph) throw new Error("No graph");
    const { strips, countStripsAbove, nodes, links } = layout(graph, rows);
    expect(strips).toHaveLength(3);
    for (const zoom of [0.25, 0.5, 1, 1.75]) {
      const room = computeStripRoom(zoom);
      for (const link of links) {
        const y = nodes.get(link.to)?.y ?? 0;
        const end = Number(link.draw(room).split(" ").at(-1));
        expect(end).toBeCloseTo(y + countStripsAbove(y) * room + 24, 0);
      }
    }
  });
  it("draws every edge as one line of straight stretches and rounded turns", () => {
    const { graph, tasks } = analysePlan(many(5));
    if (!graph) throw new Error("No graph");
    const { links, nodes } = layout(graph, tasks);
    expect(links).toHaveLength(7);
    for (const link of links) {
      expect(link.d).toMatch(/^M[\d. -]+( (L|Q)[\d. -]+)+$/);
      expect(link.d).not.toContain("C");
    }
    // Two lines into one task arrive at the same point, the middle of its edge.
    const ends = links
      .filter((l) => l.to === "C")
      .map((l) => l.d.split(" ").at(-1));
    expect(new Set(ends).size).toBe(1);
    expect(ends[0]).toBe(String((nodes.get("C")?.y ?? 0) + 24));
    // A line starts at the right edge of its source.
    const first = links.find((l) => l.from === "A");
    expect(first?.d.startsWith("M" + ((nodes.get("A")?.x ?? 0) + 196))).toBe(
      true,
    );
  });
  it("moves tasks within their step so that lines turn less", () => {
    // In the given order B sits level with A, and C, which alone leads on to D, does not.
    const { graph, tasks } = analysePlan([
      { id: "X", label: "Other start" },
      { id: "A", label: "Start" },
      { id: "B", label: "Side", needs: ["X"] },
      { id: "C", label: "Main", needs: ["A"] },
      { id: "D", label: "End", needs: ["C"] },
    ]);
    if (!graph) throw new Error("No graph");
    const { nodes, links } = layout(graph, tasks);
    const y = (id: string) => nodes.get(id)?.y;
    expect(y("C")).toBe(y("A"));
    expect(y("B")).toBe(y("X"));
    expect(y("D")).toBe(y("C"));
    // Every line is straight: no turn anywhere.
    expect(links.filter((link) => link.d.includes("Q"))).toEqual([]);
    // A step keeps its tasks in its own column and its own rows.
    expect(nodes.get("B")?.x).toBe(nodes.get("C")?.x);
    expect(new Set([y("B"), y("C")]).size).toBe(2);
  });
  it("takes a line that skips a step by the nearest clear way, not round the lane", () => {
    const { graph, tasks } = analysePlan([
      { id: "A", label: "Start" },
      { id: "B", label: "Middle", needs: ["A"] },
      { id: "C", label: "End", needs: ["A", "B"] },
    ]);
    if (!graph) throw new Error("No graph");
    const { links, nodes, height } = layout(graph, tasks);
    const skip = links.find((link) => link.from === "A" && link.to === "C");
    const ys = (skip?.d.match(/-?[\d.]+ (-?[\d.]+)/g) ?? []).map((pair) =>
      Number(pair.split(" ")[1]),
    );
    const middle = (nodes.get("A")?.y ?? 0) + 24;
    // All three sit in one row. The line goes just over it or just under it.
    expect(Math.max(...ys.map((y) => Math.abs(y - middle)))).toBeLessThan(45);
    expect(Math.max(...ys)).toBeLessThan(height - 20);
  });
  it("runs a skipping line along a clear row: straight in one lane, two turns across lanes", () => {
    const { graph, tasks } = analysePlan([
      { id: "A", label: "Start", band: "One" },
      { id: "B", label: "Middle", band: "Two", needs: ["A"] },
      { id: "C", label: "End", band: "One", needs: ["A", "B"] },
      { id: "D", label: "After", band: "Two", needs: ["C"] },
      { id: "E", label: "Last", band: "Two", needs: ["B", "D"] },
    ]);
    if (!graph) throw new Error("No graph");
    const { links } = layout(graph, tasks);
    const turns = (from: string, to: string) =>
      links.find((l) => l.from === from && l.to === to)?.d.match(/Q/g)
        ?.length ?? 0;
    // Nothing of lane One stands between A and C, so the line is straight.
    expect(turns("A", "C")).toBe(0);
    // B and E share a row, but D stands in it, so that line goes round: four turns.
    expect(turns("B", "E")).toBe(4);
    // Next steps across lanes take the two turns a change of row needs.
    expect(turns("A", "B")).toBe(2);
  });
  it("keeps every turn a clear run away from the task it leaves and the task it joins", () => {
    for (const tasks of [instrument(), componentReleases()]) {
      const { graph, tasks: all } = analysePlan(tasks);
      if (!graph) throw new Error("No graph");
      const { links, nodes } = layout(graph, all);
      for (const link of links) {
        const turns = Array.from(link.d.matchAll(/Q(-?[\d.]+) /g), (m) =>
          Number(m[1]),
        );
        if (!turns.length) continue;
        const start = (nodes.get(link.from)?.x ?? 0) + 196;
        const end = nodes.get(link.to)?.x ?? 0;
        expect(turns[0] - start).toBeGreaterThanOrEqual(24);
        expect(end - (turns.at(-1) ?? 0)).toBeGreaterThanOrEqual(24);
      }
    }
  });
  it("leaves a task as one trunk and keeps the lines of different tasks apart", () => {
    for (const tasks of [instrument(), componentReleases()]) {
      const { graph, tasks: all } = analysePlan(tasks);
      if (!graph) throw new Error("No graph");
      const { links } = layout(graph, all);
      // Where each line first changes row, and over which heights.
      const first = new Map<
        string,
        { x: number; from: number; to: number }[]
      >();
      for (const link of links) {
        const turn = link.d.match(/Q(-?[\d.]+) (-?[\d.]+)/);
        const next = link.d.match(/Q[^Q]*Q(-?[\d.]+) (-?[\d.]+)/);
        if (!turn || !next || Number(next[1]) !== Number(turn[1])) continue;
        const ys = [Number(turn[2]), Number(next[2])];
        first.set(link.from, [
          ...(first.get(link.from) ?? []),
          { x: Number(turn[1]), from: Math.min(...ys), to: Math.max(...ys) },
        ]);
      }
      const trunks = [...first.entries()].map(([id, runs]) => {
        // One trunk: every line of a task changes row at the same place.
        expect(new Set(runs.map((run) => run.x)).size, id).toBe(1);
        return {
          x: runs[0].x,
          from: Math.min(...runs.map((run) => run.from)),
          to: Math.max(...runs.map((run) => run.to)),
        };
      });
      // Two trunks that cover the same heights are at least 8px apart, or one line.
      for (const a of trunks)
        for (const b of trunks) {
          if (a === b || a.to <= b.from || b.to <= a.from) continue;
          const distance = Math.abs(a.x - b.x);
          expect(distance === 0 || distance >= 8 || distance > 100).toBe(true);
        }
    }
  });
  it("keeps the given order where moving a task would save no turn", () => {
    const { graph, tasks } = analysePlan([
      { id: "A", label: "Start" },
      { id: "B", label: "First", needs: ["A"] },
      { id: "C", label: "Second", needs: ["A"] },
      { id: "D", label: "End", needs: ["B", "C"] },
    ]);
    if (!graph) throw new Error("No graph");
    const { nodes } = layout(graph, tasks);
    expect(nodes.get("B")?.y).toBeLessThan(nodes.get("C")?.y ?? 0);
    // The first of the two is level with what it needs.
    expect(nodes.get("B")?.y).toBe(nodes.get("A")?.y);
  });
  it("draws every stretch of every line level or upright, never slanted", () => {
    const { tasks: ladders } = analysePlan(
      composePlan({ compose: [spec, build] }),
    );
    for (const tasks of [instrument(), componentReleases(), ladders]) {
      const { graph, tasks: all } = analysePlan(tasks);
      if (!graph) throw new Error("No graph");
      for (const link of layout(graph, all).links) {
        // The points a line passes through: where it starts, the corner of each turn, where it ends.
        const points = [
          link.d.match(/^M(-?[\d.]+) (-?[\d.]+)/),
          ...link.d.matchAll(/Q(-?[\d.]+) (-?[\d.]+)/g),
          link.d.match(/L(-?[\d.]+) (-?[\d.]+)$/),
        ].map((m) => [Number(m?.[1]), Number(m?.[2])]);
        for (let i = 1; i < points.length; i++)
          expect(
            points[i][0] === points[i - 1][0] ||
              points[i][1] === points[i - 1][1],
            link.from + " to " + link.to + ": " + link.d,
          ).toBe(true);
      }
    }
  });
  it("forks a line off a row before another line joins that row", () => {
    const { graph, tasks } = analysePlan([
      { id: "R6", label: "Document reader", band: "Reader" },
      { id: "R7", label: "Integrate reader", band: "Reader", needs: ["R6"] },
      { id: "E6", label: "Document editor", band: "Editor" },
      {
        id: "E7",
        label: "Integrate editor",
        band: "Editor",
        needs: ["E6", "R6"],
      },
      { id: "H6", label: "Document history", band: "History" },
      {
        id: "H7",
        label: "Integrate history",
        band: "History",
        needs: ["H6", "E6"],
      },
    ]);
    if (!graph) throw new Error("No graph");
    const { links } = layout(graph, tasks);
    const turn = (from: string, to: string) =>
      Number(
        links
          .find((link) => link.from === from && link.to === to)
          ?.d.match(/Q(-?[\d.]+) /)?.[1],
      );
    // The line down from E6 leaves the row before the line from R6 joins it,
    // so the two do not read as one line from R6 down to H7.
    expect(turn("E6", "H7")).toBeLessThan(turn("R6", "E7"));
  });
});
