import {
  html,
  LitElement,
  nothing,
  type PropertyValues,
  svg,
  unsafeCSS,
} from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { guard } from "lit/directives/guard.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import assignSteps from "./assignSteps.js";
import { ancestors, bandLabel, bandRows } from "./bands.js";
import computeStripRoom from "./computeStripRoom.js";
import { DEFAULT_BAND, UNSCHEDULED } from "./constants.js";
import {
  composePlan,
  enter,
  expand,
  graphsOf,
  type PlanManifest,
} from "./graphs.js";
import defaultTaskKinds from "./kinds.js";
import layout from "./layout.js";
import {
  analysePlan,
  type PlanGraph,
  type Progress,
  progressLabels,
  type Task,
  tasksFromTable,
} from "./plan.js";
import rescale from "./rescale.js";
import styles from "./styles.css?inline";
import type { PlanChartProps, PlanTask, PlanView, TaskKind } from "./types.js";

const views = {
  graph: "Graph",
  steps: "Steps",
  now: "What now",
  table: "Table",
} as const;

/** The least room a step needs, in pixels, before the steps fold. */
const stepWidth = 100;

function linkTo(source?: string) {
  if (!source) return;
  try {
    const url = new URL(source, document.baseURI);
    if (["https:", "http:", "file:"].includes(url.protocol)) return source;
  } catch {
    // An invalid source link must not prevent inspection of the rest of the task.
  }
}

/**
 * Explore a plan as a dependency graph, steps, prioritised work or a table.
 * Set an element ID to enable links to individual tasks.
 */
@customElement("desk-plan-chart")
export default class PlanChart extends LitElement implements PlanChartProps {
  static styles = unsafeCSS(styles);
  @property() label = "Plan";
  @property({ attribute: "for" }) source?: string;
  @property({ attribute: false }) tasks?: readonly PlanTask[];
  @property({ attribute: false }) manifest?: PlanManifest;
  @property({ attribute: false }) kinds: Readonly<Record<string, TaskKind>> =
    {};
  @property({ reflect: true }) view: PlanView = "graph";
  @property({ attribute: "hide-done", type: Boolean, reflect: true }) hideDone =
    false;
  @property({ attribute: "by-period", type: Boolean, reflect: true }) byPeriod =
    false;
  @property({ attribute: "hide-inspector", type: Boolean, reflect: true })
  hideInspector = false;
  @property({ reflect: true }) selected?: string;
  @state() private criticalOnly = false;
  @state() private sourceTasks: readonly PlanTask[] = [];
  @state() private sourceManifest?: PlanManifest;
  /** The linked graphs stepped into, outermost first. */
  @state() private path: readonly string[] = [];
  /** The linked graphs expanded in place. */
  @state() private expanded: readonly string[] = [];
  private get stated() {
    return this.tasks ? undefined : (this.manifest ?? this.sourceManifest);
  }
  private get graphs() {
    const stated = this.stated;
    return stated && expand(stated, this.expanded);
  }
  /** Expand a linked graph in place, or collapse it back to its one node. */
  private unfold(name: string) {
    this.expanded = this.expanded.includes(name)
      ? this.expanded.filter((other) => other !== name)
      : [...this.expanded, name];
    this.selected = undefined;
  }
  @state() private folded: ReadonlySet<string> = new Set();

  private toggleGroup(key: string) {
    const next = new Set(this.folded);
    if (!next.delete(key)) next.add(key);
    this.folded = next;
  }

  private showAncestors(task: Task) {
    if (!this.folded.size) return;
    const next = new Set(this.folded);
    for (const path of ancestors(task)) next.delete(JSON.stringify(path));
    if (next.size !== this.folded.size) this.folded = next;
  }

  /** Step through a linked graph's node into its own graph, or back out to a level. */
  private go(path: readonly string[]) {
    this.path = path;
    this.folded = new Set();
    this.selected = undefined;
  }
  /** The title of the linked graph being looked at, when inside one. */
  private get inside() {
    const name = this.path.at(-1);
    const graphs = this.graphs;
    return name && graphs
      ? (graphsOf(graphs).get(name)?.title ?? name)
      : undefined;
  }
  private opens(id: string) {
    const graphs = this.graphs;
    return !!graphs && graphsOf(graphs).has(id);
  }
  private plan = analysePlan([]);
  private sourceObserver?: MutationObserver;

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener("toggle", this.syncPopover);
    document.addEventListener("fullscreenchange", this.syncFullscreen);
    window.addEventListener("hashchange", this.followHash);
    this.followHash();
    this.observeSource();
  }

  disconnectedCallback() {
    this.drag = undefined;
    this.sourceObserver?.disconnect();
    window.removeEventListener("hashchange", this.followHash);
    document.removeEventListener("fullscreenchange", this.syncFullscreen);
    this.removeEventListener("toggle", this.syncPopover);
    super.disconnectedCallback();
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("source") || changed.has("tasks")) this.observeSource();
    if (
      changed.has("tasks") ||
      changed.has("manifest") ||
      changed.has("source") ||
      changed.has("sourceTasks") ||
      changed.has("sourceManifest") ||
      changed.has("path") ||
      changed.has("expanded")
    ) {
      const graphs = this.graphs;
      // Inside a linked graph, it is drawn in full and the others are doorways.
      const inside = this.path.reduce(
        (manifest, name) => manifest && enter(manifest, name),
        graphs,
      );
      this.plan = analysePlan(
        this.tasks ??
          (inside
            ? composePlan(inside, this.path.length > 0)
            : this.sourceTasks),
      );
    }
    const selected = this.selected
      ? this.plan.graph?.byId.get(this.selected)
      : undefined;
    if (
      selected &&
      (changed.has("selected") ||
        changed.has("tasks") ||
        changed.has("sourceTasks"))
    ) {
      this.showAncestors(selected);
      if (selected.state === "done") this.hideDone = false;
      if (!this.plan.graph?.critical.has(selected.id))
        this.criticalOnly = false;
    }
  }

  @state() private sourceError = "";
  private readSource(root: Element | null) {
    this.sourceError = "";
    if (root?.matches('script[type="application/json"]')) {
      try {
        // A data block holds a task array, or a manifest of graphs.
        const data = JSON.parse(root.textContent || "");
        this.sourceManifest = Array.isArray(data?.compose) ? data : undefined;
        this.sourceTasks = this.sourceManifest ? [] : data;
      } catch {
        this.sourceError =
          "Invalid plan JSON. Check the syntax of the task array.";
        this.sourceTasks = [];
      }
    } else this.sourceTasks = root ? tasksFromTable(root) : [];
  }
  private observeSource() {
    this.sourceObserver?.disconnect();
    this.sourceError = "";
    if (!this.isConnected || this.tasks !== undefined) return;
    if (!this.source) {
      this.sourceTasks = [];
      return;
    }
    const scope = this.getRootNode() as Document | ShadowRoot;
    const root = scope.getElementById(this.source);
    this.readSource(root);
    this.sourceObserver = new MutationObserver((mutations) => {
      if (root !== scope.getElementById(this.source ?? "")) {
        this.observeSource();
        return;
      }
      if (root && mutations.some((m) => root.contains(m.target)))
        this.readSource(root);
    });
    this.sourceObserver.observe(scope, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["id"],
    });
    if (root)
      this.sourceObserver.observe(root, {
        attributes: true,
        childList: true,
        subtree: true,
        characterData: true,
        attributeFilter: [
          "id",
          "data-needs",
          "data-kind",
          "data-label",
          "class",
          "data-title",
          "data-band",
          "data-groups",
          "data-period",
          "data-release",
          "data-state",
          "data-duration",
          "type",
          "data-criteria",
          "data-pr",
          "href",
        ],
      });
  }

  private get hashPrefix() {
    return `#${encodeURIComponent(this.id)}/`;
  }

  private followHash = () => {
    if (!this.id || !location.hash.startsWith(this.hashPrefix)) return;
    try {
      this.selectTask(
        decodeURIComponent(location.hash.slice(this.hashPrefix.length)),
      );
      this.reveal(true);
    } catch {
      // Ignore malformed external fragments.
    }
  };

  private selectTask(id: string) {
    this.selected = id;
    const task = this.plan.graph?.byId.get(id);
    if (task) this.showAncestors(task);
    if (task?.state === "done") this.hideDone = false;
    if (!this.plan.graph?.critical.has(id)) this.criticalOnly = false;
  }
  /**
   * Fold the steps when the canvas cannot hold them side by side.
   *
   * @note This method is impure: it sets the `folded` class on the canvas
   * outside a render. How many steps there are depends on the plan, so a
   * container query cannot tell, and the width is known only once the canvas
   * is laid out.
   */
  private foldSteps(canvas: Element) {
    const count = canvas
      .querySelector<HTMLElement>(".steps")
      ?.style.getPropertyValue("--steps");
    canvas.classList.toggle(
      "folded",
      canvas.clientWidth < Number(count) * stepWidth,
    );
  }
  private stepsObserver =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(([{ target }]) => this.foldSteps(target));

  protected updated(changed: PropertyValues) {
    this.stepsObserver?.disconnect();
    const steps = this.renderRoot.querySelector(".steps")?.parentElement;
    if (steps) {
      // Fold before the selection is revealed, which measures the cards.
      this.foldSteps(steps);
      this.stepsObserver?.observe(steps);
    }
    // Start at the content origin, leaving half a viewport of travel on every side.
    const viewport = this.renderRoot.querySelector<HTMLElement>(".viewport");
    const canvas = viewport?.parentElement;
    if (
      viewport &&
      canvas &&
      (!viewport.hasAttribute("data-ready") ||
        changed.has("tasks") ||
        changed.has("byPeriod") ||
        changed.has("criticalOnly"))
    ) {
      canvas.scrollLeft = viewport.clientWidth / 2;
      canvas.scrollTop = viewport.clientHeight / 2;
      viewport.setAttribute("data-ready", "");
    } else if (viewport && canvas && changed.has("folded")) {
      // Folding can leave the viewport in the extra space reserved for panning.
      // Keep the content in view without jumping back to the selected task.
      const limit = (
        offset: number,
        size: number,
        extent: number,
        margin: number,
      ) => Math.min(offset, Math.max(margin, extent - size - margin));
      canvas.scrollLeft = limit(
        canvas.scrollLeft,
        canvas.clientWidth,
        canvas.scrollWidth,
        viewport.clientWidth / 2,
      );
      canvas.scrollTop = limit(
        canvas.scrollTop,
        canvas.clientHeight,
        canvas.scrollHeight,
        viewport.clientHeight / 2,
      );
    }
    if (
      (!changed.has("hideDone") && !changed.has("folded")) ||
      changed.has("selected") ||
      changed.has("tasks")
    )
      this.reveal();
  }
  private async reveal(scrollPage = false) {
    await this.updateComplete;
    const container = this.renderRoot.querySelector(".canvas");
    const active = this.renderRoot.querySelector<HTMLButtonElement>(
      '.canvas button[aria-pressed="true"]:not([hidden])',
    );
    if (!active || !container) return;
    if (scrollPage && this.selected && this.plan.graph?.byId.has(this.selected))
      active.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    const box = container.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    const legend =
      container.querySelector<HTMLElement>(".periods, .step-legend")
        ?.offsetHeight ?? 0;
    if (item.top < box.top + legend + 6 || item.bottom > box.bottom)
      container.scrollTop += item.top - box.top - Math.max(48, legend + 14);
    if (item.left < box.left || item.right > box.right)
      container.scrollLeft += item.left - box.left - 18;
  }

  private choose(id: string) {
    this.selectTask(id);
    if (this.id) {
      const hash = this.hashPrefix + encodeURIComponent(id);
      if (location.hash !== hash) location.hash = hash;
    }
    this.reveal();
    this.dispatchEvent(
      new CustomEvent("task-select", {
        detail: { id },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private kind(task: PlanTask): TaskKind {
    const name = task.kind || "code";
    const defaults: Readonly<Record<string, TaskKind>> = defaultTaskKinds;
    if (Object.hasOwn(this.kinds, name))
      return { color: defaults[name]?.color, ...this.kinds[name] };
    if (Object.hasOwn(defaults, name)) return defaults[name];
    return { label: name, symbol: "·" };
  }

  private badge(progress: Progress) {
    return html`<span class="status" data-state=${progress}><span aria-hidden="true"></span>${progressLabels[progress]}</span>`;
  }

  private toggle(
    name: string,
    label: string,
    pressed: boolean,
    action: () => void,
    disabled = false,
  ) {
    return html`<button type="button" class=${name} aria-pressed=${pressed} ?disabled=${disabled} @click=${action}>${label}</button>`;
  }

  // Scale the existing diagram without rendering every task on each input.
  private zoom = 100;
  private wheelZoom(event: WheelEvent) {
    if (!event.deltaY || event.ctrlKey || event.metaKey || !event.cancelable)
      return;
    event.preventDefault();
    const canvas = event.currentTarget as HTMLElement;
    const rect = canvas.getBoundingClientRect();
    // The canvas can be taller than the viewport, beside a long inspector.
    const viewport = canvas.querySelector(".viewport");
    if (!viewport) return;
    const units = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 300 : 1;
    const step = Math.max(
      1,
      Math.min(20, Math.round((Math.abs(event.deltaY) * units) / 10)),
    );
    const value = Math.max(
      25,
      Math.min(175, this.zoom - Math.sign(event.deltaY) * step),
    );
    if (value !== this.zoom)
      this.scaleGraph(
        value,
        event.clientX - rect.left - viewport.clientWidth / 2,
        event.clientY - rect.top - viewport.clientHeight / 2,
      );
  }

  private scaleGraph(value: number, x = 0, y = 0) {
    const canvas = this.renderRoot.querySelector<HTMLElement>(".canvas");
    const geometry = this.geometry?.result;
    if (!canvas || !geometry) return;
    // The half-viewport gutters put the diagram origin at the viewport centre.
    const [from, to] = [this.zoom / 100, value / 100];
    const { strips, links, headerHeight } = geometry;
    // The period row keeps its height, so scaling starts below it.
    const plot = canvas.scrollTop + y - headerHeight;
    const left = ((canvas.scrollLeft + x) * to) / from - x;
    const top =
      (plot > 0 ? rescale(plot, strips, from, to) : plot) + headerHeight - y;
    this.zoom = value;
    canvas.style.setProperty("--graph-zoom", String(to));
    // Tasks and headings follow the property. Only a path has to be redrawn.
    const room = computeStripRoom(to);
    if (room !== computeStripRoom(from))
      for (const path of canvas.querySelectorAll<SVGElement>(".edge")) {
        const link = links.at(Number(path.dataset.link));
        if (link) path.setAttribute("d", link.draw(room));
      }
    canvas.scrollTo({ left, top });
    const slider =
      this.renderRoot.querySelector<HTMLInputElement>(".zoom input");
    const reset = this.renderRoot.querySelector(".zoom button");
    if (slider) {
      slider.value = String(value);
      slider.setAttribute("aria-valuetext", value + "%");
    }
    if (reset?.lastChild) reset.lastChild.nodeValue = value + "%";
  }

  @state() private fullscreen = false;
  private syncFullscreen = () => {
    this.fullscreen = this.matches(":fullscreen");
  };
  private async toggleFullscreen() {
    if (this.fullscreen) {
      if (this.matches(":fullscreen")) await document.exitFullscreen();
      else this.hidePopover();
      this.fullscreen = false;
      return;
    }
    try {
      await this.requestFullscreen();
    } catch {
      // Embedded previews may forbid the Fullscreen API.
      this.popover = "auto";
      this.showPopover();
      this.fullscreen = true;
    }
  }

  private syncPopover = () => {
    if (this.popover && !this.matches(":popover-open")) {
      this.removeAttribute("popover");
      this.fullscreen = false;
    }
  };
  private toolbar(graph: PlanGraph, done: number) {
    return html`<header>
      <h2>${this.inside ?? this.label}</h2>
      <div class="summary">
        <progress aria-label="Completed tasks" value=${done} max=${this.plan.tasks.length}></progress>
        <span>${done} of ${this.plan.tasks.length} done</span>
      </div>
    </header>
    <nav aria-label="Plan views">
      ${(Object.keys(views) as PlanView[]).map(
        (view) =>
          html`<button type="button" aria-pressed=${this.view === view} @click=${() => {
            this.view = view;
            this.reveal();
          }}>${views[view]}</button>`,
      )}
      <div class="tools">
        ${
          this.view === "graph"
            ? html`<div class="zoom">
          <input type="range" min="25" max="175" step="1" aria-label="Graph zoom" aria-valuetext=${this.zoom + "%"} .value=${String(this.zoom)}
            @input=${(event: Event) => this.scaleGraph((event.currentTarget as HTMLInputElement).valueAsNumber)}>
          <button type="button" aria-label="Reset zoom to 100%" title="Reset zoom" @click=${() => this.scaleGraph(100)}>${this.zoom + "%"}</button>
        </div>`
            : nothing
        }
        ${this.toggle("hide-done", "Hide done", this.hideDone, () => {
          this.hideDone = !this.hideDone;
        })}
        ${this.toggle(
          "critical-toggle",
          "Critical path",
          this.criticalOnly,
          () => {
            this.criticalOnly = !this.criticalOnly;
          },
          !graph.critical.size && !this.criticalOnly,
        )}
        ${
          (this.view === "graph" || this.view === "steps") &&
          this.plan.tasks.some((t) => t.period)
            ? this.toggle("period-toggle", "By period", this.byPeriod, () => {
                this.byPeriod = !this.byPeriod;
              })
            : nothing
        }
        ${this.toggle(
          "inspector-toggle",
          "Details",
          !this.hideInspector,
          () => {
            this.hideInspector = !this.hideInspector;
          },
        )}
        ${this.toggle("fullscreen-toggle", this.fullscreen ? "Exit fullscreen" : "Fullscreen", this.fullscreen, () => this.toggleFullscreen())}
      </div>
    </nav>`;
  }

  // Keep taps and keyboard activation native. Capture only after intentional movement.
  private drag?: {
    id: number;
    x: number;
    y: number;
    left: number;
    top: number;
  };
  private startPan(event: PointerEvent) {
    if (event.pointerType === "touch" || !event.isPrimary || event.button !== 0)
      return;
    const canvas = event.currentTarget as HTMLElement;
    if (
      canvas.scrollWidth <= canvas.clientWidth &&
      canvas.scrollHeight <= canvas.clientHeight
    )
      return;
    this.drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: canvas.scrollLeft,
      top: canvas.scrollTop,
    };
  }
  private pan(event: PointerEvent) {
    const drag = this.drag;
    if (!drag || drag.id !== event.pointerId) return;
    const canvas = event.currentTarget as HTMLElement;
    if (!(event.buttons & 1)) {
      this.endPan(event);
      return;
    }
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y;
    if (!canvas.hasPointerCapture(event.pointerId)) {
      if (Math.hypot(dx, dy) < 5) return;
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add("panning");
    }
    canvas.scrollTo({
      left: drag.left - dx,
      top: drag.top - dy,
      behavior: "instant",
    });
  }
  private endPan(event: PointerEvent) {
    if (this.drag?.id !== event.pointerId) return;
    this.drag = undefined;
    (event.currentTarget as HTMLElement).classList.remove("panning");
  }

  private renderGroupToggle(
    key: string,
    path: readonly string[],
    count: number,
  ) {
    const open = !this.folded.has(key);
    const label = path.join(" / ");
    return html`<button type="button" aria-expanded=${open} aria-label=${label} title=${label} @click=${() => this.toggleGroup(key)}>
      <span aria-hidden="true">${open ? "▾" : "▸"}</span> <strong>${path.at(-1)}</strong> · ${count}
    </button>`;
  }

  private renderLaneName({ band, tasks }: { band: string; tasks: Task[] }) {
    const expanded = this.expanded.filter((name) =>
      tasks.some((task) => task.id.startsWith(name + ":")),
    );
    return html`<span title=${band}><strong>${band}</strong> · ${tasks.length}
      ${expanded.map((name) => html`<button type="button" class="collapse" aria-label=${"Collapse " + name} title=${"Collapse " + name + " to one node"} @click=${() => this.unfold(name)}>−</button>`)}
    </span>`;
  }

  private geometry?: {
    graph: PlanGraph;
    grouped: boolean;
    critical: boolean;
    folded: ReadonlySet<string>;
    result: ReturnType<typeof layout>;
  };
  private diagram(graph: PlanGraph, tasks: Task[], active: string) {
    const cache = this.geometry;
    if (
      !cache ||
      cache.graph !== graph ||
      cache.grouped !== this.byPeriod ||
      cache.folded !== this.folded ||
      cache.critical !== this.criticalOnly
    ) {
      this.geometry = {
        graph,
        grouped: this.byPeriod,
        critical: this.criticalOnly,
        folded: this.folded,
        result: layout(
          graph,
          this.criticalOnly ? tasks : this.plan.tasks,
          this.byPeriod,
          this.folded,
        ),
      };
    }
    const visibleIds = new Set(tasks.map((task) => task.id));
    // Everything the selected task waits on, and everything that waits on it.
    const reach = (next: (id: string) => readonly string[]) => {
      const seen = new Set([active]);
      for (const id of seen) for (const other of next(id)) seen.add(other);
      return seen;
    };
    const upstream = reach((id) => graph.byId.get(id)?.needs ?? []);
    const downstream = reach((id) => graph.children.get(id) ?? []);
    // Lines are solid, so the selected task's lines are drawn last, on top.
    const weight = (link: { from: string; to: string }) =>
      link.from === active || link.to === active
        ? 2
        : (upstream.has(link.from) && upstream.has(link.to)) ||
            (downstream.has(link.from) && downstream.has(link.to))
          ? 1
          : 0;
    const {
      nodes,
      lanes,
      sections,
      countStripsAbove,
      links,
      width,
      height,
      groups,
      headerHeight,
      heading,
      nodeWidth,
      nodeHeight,
    } = this.geometry!.result;
    const room = computeStripRoom(this.zoom / 100);
    // Below 100% the headings above a height push it down. See --room.
    const lower = (y: number) =>
      `calc(${y}px + ${countStripsAbove(y)} * var(--room, 0px))`;
    return html`<div class="viewport" style=${styleMap({ height: height + headerHeight + "px" })}><div class="surface"><div class="diagram" style=${styleMap({ width: `${width}px`, "--node-width": nodeWidth + "px", "--node-height": nodeHeight + "px", "--heading": heading + "px" })}>
      ${groups.length ? html`<div class="periods" style=${styleMap({ height: headerHeight + "px" })}>${groups.map((group) => html`<div class="period" style=${styleMap({ "--width": group.width + "px" })} title=${group.period}><span><strong>${group.period}</strong> · ${group.count}</span></div>`)}</div>` : nothing}
      <div class="plot" style=${styleMap({ height: lower(height) })}>
      ${groups.slice(1).map((group) => html`<div class="divider" aria-hidden="true" style=${styleMap({ left: group.left + "px" })}></div>`)}
      ${repeat(
        sections,
        (section) => section.key,
        ({ key, path, count, top }) => {
          return html`<div class="section" style=${styleMap({ top: lower(top), "--indent": String(path.length - 1) })}>${this.renderGroupToggle(key, path, count)}</div>`;
        },
      )}
      ${lanes.map((lane) => html`<div class="band" style=${styleMap({ top: lower(lane.top), "--indent": String(lane.indent) })}>${this.renderLaneName(lane)}</div>`)}
      <svg width=${width} aria-hidden="true">
        <defs>
          <marker id="arrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L6 3 L0 6Z" /></marker>
        </defs>
        ${[...links].sort((a, b) => weight(a) - weight(b)).map((link) => (!visibleIds.has(link.from) || !visibleIds.has(link.to) ? nothing : svg`<path class="edge" data-link=${links.indexOf(link)} data-near=${link.from === active || link.to === active} data-path=${(upstream.has(link.from) && upstream.has(link.to)) || (downstream.has(link.from) && downstream.has(link.to))} marker-end="url(#arrow)" d=${link.draw(room)}/>`))}
      </svg>
      ${this.plan.tasks.map((task) => {
        // Keep a stable button per task across filter changes. Moving a task
        // only changes its coordinates, leaving the label and status intact.
        const position = visibleIds.has(task.id)
          ? nodes.get(task.id)
          : undefined;
        const x = position?.x,
          y = position?.y;
        const top = y === undefined ? undefined : lower(y);
        return guard([task, x, top, this.kinds, active === task.id], () => {
          const visible = !!position;
          const kind = this.kind(task);
          const progress = graph.progress(task);
          return html`<button type="button" class=${visible ? "node" : nothing} ?hidden=${!visible} data-state=${progress} data-kind=${task.kind ?? nothing} aria-pressed=${active === task.id} @dblclick=${() => {
            if (this.opens(task.id)) this.go([...this.path, task.id]);
          }}
          aria-description=${task.period ? "Period " + task.period : nothing} title=${task.label} style=${styleMap({ left: x === undefined ? undefined : `${x}px`, top, "--kind": kind.color })} @click=${() => this.choose(task.id)}>
          <span class="node-top"><code>${task.id}</code><span class="kind"><span aria-hidden="true">${kind.symbol}</span> ${kind.label}</span></span>
          <span class="node-name">${task.label}${task.summary ? html` <small>${task.summary}</small>` : nothing}</span>
          ${this.badge(progress)}
        </button>${
          visible && this.opens(task.id)
            ? html`<button type="button" class="expand" aria-label=${"Expand " + task.label} title="Expand in place" style=${styleMap({ left: `${(x ?? 0) + nodeWidth - 12}px`, top })} @click=${() => this.unfold(task.id)}>+</button>`
            : nothing
        }`;
        });
      })}
    </div></div></div></div>`;
  }

  private renderSteps(graph: PlanGraph, tasks: Task[], active: string) {
    // Count over the whole plan, so that a filter never renumbers a step.
    const { steps, periods } = assignSteps(
      graph,
      this.plan.tasks,
      this.byPeriod,
    );
    const getStep = (task: Task) => {
      const step = steps.get(task.id);
      if (step === undefined)
        throw new Error("Task " + task.id + " has no step.");
      return step;
    };
    const visible = new Set(tasks);
    // A step without a visible task takes no column.
    const columns = [...new Set(tasks.map(getStep))]
      .sort((a, b) => a - b)
      .map((step) => {
        const period = periods.find((p) => step >= p.start && step < p.end);
        return {
          step,
          period,
          name: "Step " + (step - (period?.start ?? 0) + 1),
        };
      });
    // The totals follow the critical path, as in the graph, and no other filter.
    const counted = this.criticalOnly ? tasks : this.plan.tasks;
    const rows = bandRows(counted, this.folded);
    const only = rows.at(0);
    const named =
      rows.length > 1 || only?.kind === "group" || only?.band !== DEFAULT_BAND;
    return html`<div class="steps" style=${styleMap({ "--steps": String(columns.length) })}>
      <div class="step-legend" aria-hidden="true">
        ${periods.map((period) => {
          const own = columns.filter((column) => column.period === period);
          const first = own.at(0);
          if (!first) return nothing;
          return html`<div class="step-period" title=${period.period} style=${styleMap({ "grid-column": `${columns.indexOf(first) + 1} / span ${own.length}` })}><strong>${period.period}</strong> · ${counted.filter((task) => (task.period ?? UNSCHEDULED) === period.period).length}</div>`;
        })}
        ${columns.map(({ name }, index) => html`<div style=${styleMap({ "grid-column": String(index + 1) })}>${name}</div>`)}
      </div>
      ${rows.map((row) => {
        if (row.kind === "group")
          return html`<div class="step-group" style=${styleMap({ "--indent": String(row.path.length - 1) })}>${this.renderGroupToggle(row.key, row.path, row.count)}</div>`;
        const shown = row.tasks.filter((task) => visible.has(task));
        const lead = shown.at(0);
        return html`${named ? html`<div class="step-band" style=${styleMap({ "--indent": String(row.indent) })}>${this.renderLaneName(row)}</div>` : nothing}
        ${
          lead
            ? html`<ol role="list" aria-label=${named ? bandLabel(lead) : "Steps"}>${columns.map(
                ({ step, period, name }, index) => {
                  const cards = shown.filter((task) => getStep(task) === step);
                  if (!cards.length) return nothing;
                  return html`<li style=${styleMap({ "--column": String(index + 1) })}>
                  <span class="step-name">${period ? period.period + " · " : nothing}${name}</span>
                  ${cards.map((task) => {
                    const progress = graph.progress(task);
                    return html`<button type="button" class="card" data-state=${progress} aria-pressed=${active === task.id} @click=${() => this.choose(task.id)}><span><code>${task.id}</code> <span class="card-name">${task.label}</span></span> ${this.badge(progress)}</button>`;
                  })}</li>`;
                },
              )}</ol>`
            : nothing
        }`;
      })}
    </div>`;
  }

  private priorities(graph: PlanGraph, tasks: Task[], active: string) {
    return html`<div class="priorities">
    ${(Object.keys(progressLabels) as Progress[]).map((progress) => {
      const group = tasks
        .filter((task) => graph.progress(task) === progress)
        .sort(
          (a, b) =>
            (graph.impact.get(b.id)?.size ?? 0) -
            (graph.impact.get(a.id)?.size ?? 0),
        );
      if (!group.length) return nothing;
      return html`<details ?open=${progress !== "done" || group.some((t) => t.id === active)}>
        <summary>${this.badge(progress)} · ${group.length}</summary>
        <ul>${group.map(
          (
            task,
          ) => html`<li><button type="button" aria-pressed=${active === task.id} @click=${() => this.choose(task.id)}>
          <code>${task.id}</code> ${task.label}
          <small>${progress === "waiting" ? `Needs ${task.needs.filter((id) => graph.byId.get(id)?.state !== "done").join(", ")}` : bandLabel(task)}
          ${progress !== "done" && graph.impact.get(task.id)?.size ? ` · Holds up ${graph.impact.get(task.id)?.size}` : nothing}</small>
        </button></li>`,
        )}</ul>
      </details>`;
    })}
    </div>`;
  }

  private table(tasks: Task[], graph?: PlanGraph, active?: string) {
    const periods = tasks.some((t) => t.period);
    return html`<table>
      <thead><tr><th>Task</th><th>Workstream</th>${periods ? html`<th>Period</th>` : nothing}<th>Kind</th><th>Status</th><th>Needs</th></tr></thead>
      <tbody>${tasks.map(
        (task) => html`<tr>
        <th scope="row">${graph ? html`<button type="button" aria-pressed=${active === task.id} @click=${() => this.choose(task.id)}><code>${task.id}</code> ${task.label}</button>` : html`${task.id} ${task.label}`}</th>
        <td>${bandLabel(task)}</td>${periods ? html`<td>${task.period ?? UNSCHEDULED}</td>` : nothing}<td>${this.kind(task).label}</td>
        <td>${graph ? this.badge(graph.progress(task)) : task.state}</td><td>${task.needs.join(", ") || "—"}</td>
      </tr>`,
      )}</tbody>
    </table>`;
  }

  private detailsWidth = 28;
  private resizeDetails(handle: HTMLElement, width: number) {
    const panel = handle.parentElement;
    if (!panel?.clientWidth) return;
    const min = Math.ceil(24000 / panel.clientWidth);
    this.detailsWidth = Math.max(min, Math.min(55, Math.round(width)));
    panel.style.setProperty("--details-width", this.detailsWidth + "%");
    handle.setAttribute("aria-valuenow", String(this.detailsWidth));
    handle.setAttribute("aria-valuemin", String(min));
  }

  private divider() {
    return html`<div class="divider-handle" role="separator" tabindex="0"
      aria-label="Task details width" aria-orientation="vertical"
      aria-controls="details" aria-valuemin="0" aria-valuemax="55" aria-valuenow=${this.detailsWidth}
      title="Drag or use arrow keys to resize. Double-click to reset."
      @pointerdown=${(e: PointerEvent) => {
        if (e.button === 0)
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      @pointermove=${(e: PointerEvent) => {
        const handle = e.currentTarget as HTMLElement;
        if (!handle.hasPointerCapture(e.pointerId)) return;
        const box = handle.parentElement!.getBoundingClientRect();
        const width =
          getComputedStyle(handle).direction === "rtl"
            ? e.clientX - box.left
            : box.right - e.clientX;
        this.resizeDetails(
          handle,
          (100 * (width - handle.clientWidth / 2)) / box.width,
        );
      }}
      @dblclick=${(e: MouseEvent) => this.resizeDetails(e.currentTarget as HTMLElement, 28)}
      @keydown=${(e: KeyboardEvent) => {
        const handle = e.currentTarget as HTMLElement;
        const step = getComputedStyle(handle).direction === "rtl" ? -2 : 2;
        const widths: Record<string, number> = {
          ArrowLeft: this.detailsWidth + step,
          ArrowRight: this.detailsWidth - step,
          Home: 0,
          End: 55,
          Enter: 28,
        };
        if (!Object.hasOwn(widths, e.key)) return;
        e.preventDefault();
        this.resizeDetails(handle, widths[e.key]);
      }}></div>`;
  }

  private inspector(graph: PlanGraph, task: Task) {
    const source = linkTo(task.href);
    const url = task.pullRequest ? URL.parse(task.pullRequest) : null;
    const review =
      url && ["http:", "https:"].includes(url.protocol) ? url : null;
    const number = review && review.pathname.match(/^\/(.+)\/pull\/(\d+)\/?$/);
    const links = (ids: readonly string[]) =>
      ids.length
        ? html`<ul>${ids.map((id) => {
            const related = graph.byId.get(id);
            if (!related) return nothing;
            return html`<li><button type="button" @click=${() => this.choose(id)}><code>${id}</code> ${related.label} ${this.badge(graph.progress(related))}</button></li>`;
          })}</ul>`
        : "None";
    const count = graph.impact.get(task.id)?.size;
    return html`<aside id="details" aria-label="Task inspector" aria-live="polite">
      <div class="node-top"><code>${task.id}</code>${this.badge(graph.progress(task))}</div>
      <h3>${task.label}</h3>
      <small>${this.kind(task).label} · ${bandLabel(task)}${task.period ? " · " + task.period : ""}</small>
      ${task.description ? html`<p>${task.description}</p>` : nothing}
      ${this.opens(task.id) ? html`<p><button type="button" class="open-graph" @click=${() => this.go([...this.path, task.id])}>Open this graph ›</button></p>` : nothing}
      ${count && task.state !== "done" ? html`<p>Holds up <strong>${count}</strong> unfinished ${count === 1 ? "task" : "tasks"}.</p>` : nothing}
      ${graph.critical.has(task.id) ? html`<p class="critical">On the critical path</p>` : nothing}
      <dl>
        ${review ? html`<dt>Pull request</dt><dd><a class="pull-request" href=${review.href}>${number ? number[1] + "#" + number[2] : review.host + review.pathname}</a></dd>` : nothing}
        ${task.acceptanceCriteria?.length ? html`<dt>Acceptance criteria</dt><dd><ul class="criteria">${task.acceptanceCriteria.map((criterion) => html`<li>${criterion}</li>`)}</ul></dd>` : nothing}
        <dt>Prerequisites</dt><dd>${links(task.needs)}</dd>
        <dt>Direct dependents</dt><dd>${links(graph.children.get(task.id) ?? [])}</dd>
      </dl>
      <footer>
        ${source ? html`<a href=${source}>Source row ↗</a>` : nothing}
        ${this.id ? html`<a href=${this.hashPrefix + encodeURIComponent(task.id)}>Permalink</a>` : nothing}
      </footer>
    </aside>`;
  }

  protected render() {
    const { tasks, graph, issues } = this.plan;
    if (this.sourceError || (!tasks.length && issues.length))
      return html`<p role="alert">${this.sourceError || issues[0]}</p><slot></slot>`;
    if (!tasks.length)
      return html`<slot><p role="status">No tasks found. Supply tasks or name a table with data-needs rows.</p></slot>`;
    if (!graph)
      return html`<section aria-label=${this.label}>
      <div role="alert">${issues.map((issue) => html`<p>${issue}</p>`)}</div>
      <div class="canvas" style=${styleMap({ "--graph-zoom": String(this.zoom / 100) })} tabindex="0" role="region" aria-label="Unordered tasks">${this.table(tasks)}</div>
    </section>`;
    const done = tasks.filter((t) => t.state === "done").length;
    const visible = tasks.filter(
      (t) =>
        (!this.hideDone || t.state !== "done") &&
        (!this.criticalOnly || graph.critical.has(t.id)),
    );
    const task =
      visible.find((t) => t.id === this.selected) ??
      visible.find((t) => t.state === "owner") ??
      visible.find((t) => t.state === "doing") ??
      visible.find((t) => graph.progress(t) === "planned") ??
      visible[0];
    return html`<section aria-label=${this.label}>
      ${
        this.path.length
          ? html`<nav class="graphs" aria-label="Task graphs"><button type="button" class="back" @click=${() => this.go(this.path.slice(0, -1))}>← ${this.path.length > 1 ? (graphsOf(this.graphs ?? { compose: [] }).get(this.path[this.path.length - 2])?.title ?? this.path[this.path.length - 2]) : this.label}</button></nav>`
          : nothing
      }
      ${this.toolbar(graph, done)}
      ${this.criticalOnly ? html`<p class="trail">${[...graph.critical].join(" → ")} · ${graph.total} remaining units</p>` : nothing}
      ${
        task
          ? html`<div class="workspace" style=${styleMap({ "--details-width": this.detailsWidth + "%" })}>
        <div class="canvas" style=${styleMap({ "--graph-zoom": String(this.zoom / 100) })} tabindex="0" role="region" @wheel=${this.view === "graph" ? this.wheelZoom : nothing} @pointerdown=${this.view === "graph" ? this.startPan : nothing} @pointermove=${this.pan} @pointerup=${this.endPan} @pointercancel=${this.endPan} @lostpointercapture=${this.endPan} aria-label=${`${this.label} tasks`}>
          ${this.view === "steps" ? this.renderSteps(graph, visible, task.id) : this.view === "now" ? this.priorities(graph, visible, task.id) : this.view === "table" ? this.table(visible, graph, task.id) : this.diagram(graph, visible, task.id)}
        </div>
        ${this.hideInspector ? nothing : html`${this.divider()}${this.inspector(graph, task)}`}
      </div>`
          : html`<p role="status">No tasks match the current view.</p>`
      }
    </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "desk-plan-chart": PlanChart;
  }
}
