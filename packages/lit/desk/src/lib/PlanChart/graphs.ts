import type { PlanTask } from "./types.js";

/** One work node of a task graph. Its id is local to its file. */
export interface GraphNode {
  id: string;
  label: string;
  kind?: string;
  /** A node of this graph (`B1`), a node of another (`spec:S7`), or a whole linked graph (`api`). */
  needs?: readonly string[];
  period?: string;
  release?: string;
  owner?: string;
  state?: string;
  description?: string;
  /**
   * For kind `graph`: the linked graph this node stands for.
   * Join a linked graph at one entry and leave it at one exit where you can.
   * Several points are allowed and drawn, and are not recommended.
   */
  graph?: string;
}

/** A task graph: work nodes and what each needs, in no order. Pages and charts are views of it. */
export interface TaskGraph {
  graph: string;
  title: string;
  owner?: string;
  /** The page drawn from this graph. A linked graph's node opens it. */
  page?: string;
  nodes?: readonly GraphNode[];
  bands?: readonly {
    name: string;
    /** Enclosing groups, outermost first. Equal paths across files share a group. */
    groups?: readonly string[];
    nodes: readonly GraphNode[];
  }[];
}

/** Which graphs are drawn node by node, and which stand as one node each. */
export interface PlanManifest {
  title?: string;
  compose: readonly TaskGraph[];
  link?: Readonly<Record<string, TaskGraph>>;
}

const nodes = (graph: TaskGraph) => [
  ...(graph.nodes ?? []).map((node) => ({
    node,
    band: graph.title,
    groups: undefined,
  })),
  ...(graph.bands ?? []).flatMap((band) =>
    band.nodes.map((node) => ({ node, band: band.name, groups: band.groups })),
  ),
];
const done = (state?: string) =>
  /^(done|met|merged|closed|ruled)\b/i.test(state ?? "");

/** Every graph a manifest knows, composed or linked, by name. */
export function graphsOf(manifest: PlanManifest) {
  return new Map<string, TaskGraph>([
    ...manifest.compose.map((graph) => [graph.graph, graph] as const),
    ...Object.entries(manifest.link ?? {}),
  ]);
}

/**
 * Step through a linked graph's node into its own graph. Inside, that graph
 * is drawn node by node and every other graph becomes a doorway in turn.
 */
export function enter(manifest: PlanManifest, name: string): PlanManifest {
  const graphs = graphsOf(manifest);
  const graph = graphs.get(name);
  if (!graph) return manifest;
  graphs.delete(name);
  return {
    title: graph.title,
    compose: [graph],
    link: Object.fromEntries(graphs),
  };
}

/**
 * Expand linked graphs in place: each is drawn node by node with the rest.
 * Nothing is lost, so leaving a name out again collapses it back to one node.
 */
export function expand(
  manifest: PlanManifest,
  names: Iterable<string>,
): PlanManifest {
  const link = { ...manifest.link };
  const compose = [...manifest.compose];
  for (const name of names) {
    if (!link[name]) continue;
    compose.push(link[name]);
    delete link[name];
  }
  return { ...manifest, compose, link };
}

/**
 * Draw every node of the composed graphs in one graph, and each linked graph
 * as one node: a doorway to a whole other graph. With `referenced`, a linked
 * graph that no node names is left out.
 */
export function composePlan(
  manifest: PlanManifest,
  referenced = false,
): PlanTask[] {
  const link = manifest.link ?? {};
  const tasks: PlanTask[] = [];
  const stated = new Set<string>();
  // A linked graph shows its own progress and owner, read from its file.
  const door = (
    name: string,
    node?: GraphNode,
    needs: string[] = [],
    placement?: Pick<PlanTask, "band" | "groups">,
  ) => {
    const graph = link[name];
    const all = graph ? nodes(graph) : [];
    const complete = all.filter(({ node: s }) => done(s.state)).length;
    stated.add(name);
    tasks.push({
      id: name,
      kind: "graph",
      label: node?.label ?? graph?.title ?? name,
      band: "Linked graphs",
      ...placement,
      needs,
      period: node?.period ?? node?.release,
      href: graph?.page,
      summary: graph ? `${complete} of ${all.length}` : undefined,
      state: (!graph
        ? node?.state
        : complete === all.length && all.length
          ? "done"
          : complete ||
              all.some(({ node: s }) =>
                /^(doing|under way)/i.test(s.state ?? ""),
              )
            ? "doing"
            : "planned") as PlanTask["state"],
      description: graph
        ? `${complete} of ${all.length} done${graph.owner ? " · kept by " + graph.owner : ""}`
        : node?.description,
    });
  };
  const composed = new Map(
    manifest.compose.map((graph) => [graph.graph, graph]),
  );
  const entries = new Map<string, string[]>();
  for (const graph of manifest.compose) {
    // Inside a file an id is local. Across files it is written graph:id.
    // A node of kind graph is the linked graph's own node, under its name.
    const local = new Map(
      nodes(graph).map(({ node }) => [
        node.id,
        node.kind === "graph"
          ? (node.graph ?? node.id)
          : graph.graph + ":" + node.id,
      ]),
    );
    const reference = (id: string) => local.get(id) ?? id;
    for (const { node, band, groups } of nodes(graph)) {
      const needs = (node.needs ?? []).map(reference);
      if (node.kind === "graph") {
        const target = node.graph ?? node.id;
        // An expanded graph has no node. What its node needed, its first nodes need.
        if (composed.has(target)) entries.set(target, needs);
        else
          door(
            target,
            node,
            needs,
            groups?.length ? { band, groups } : undefined,
          );
        continue;
      }
      tasks.push({
        id: graph.graph + ":" + node.id,
        label: node.label,
        kind: node.kind,
        band,
        groups,
        needs,
        period: node.period ?? node.release,
        state: node.state as PlanTask["state"],
        description:
          [node.description, node.owner && "Kept by " + node.owner]
            .filter(Boolean)
            .join(" · ") || undefined,
      });
    }
  }
  // A need on a whole graph that is drawn node by node waits on its last nodes.
  const inside = (name: string) =>
    tasks.filter((t) => t.id.startsWith(name + ":"));
  const last = (name: string) => {
    const own = inside(name);
    const needed = new Set(own.flatMap((task) => task.needs ?? []));
    return own.filter((task) => !needed.has(task.id)).map((task) => task.id);
  };
  for (const [name, needs] of entries)
    for (const task of inside(name))
      if (!task.needs?.some((id) => id.startsWith(name + ":")))
        task.needs = [...(task.needs ?? []), ...needs];
  for (const task of tasks)
    task.needs = task.needs?.flatMap((id) =>
      composed.has(id) ? last(id) : [id],
    );
  const named = (name: string) =>
    tasks.some((task) =>
      task.needs?.some((id) => id === name || id.startsWith(name + ":")),
    );
  for (const name of Object.keys(link))
    if (!stated.has(name) && (!referenced || named(name))) door(name);
  return tasks;
}
