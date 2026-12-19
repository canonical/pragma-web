import type { PlanTask, TaskState } from "./types.js";

export type Progress = TaskState | "waiting";
export type Task = PlanTask & {
  state: TaskState;
  band: string;
  needs: readonly string[];
  description?: string;
};

export const progressLabels = {
  owner: "With owner",
  doing: "In progress",
  planned: "Ready",
  waiting: "Waiting",
  apart: "Set aside",
  unknown: "Check state",
  done: "Done",
} as const satisfies Record<Progress, string>;

function status(text: string): TaskState {
  if (/^(done|met|merged|closed|ruled)\b/i.test(text)) return "done";
  if (
    /^(doing|under way|building|in progress|built and reviewed)\b/i.test(text)
  )
    return "doing";
  // Held is waiting on a decision only the owner can take. Set aside is parked.
  if (/^(owner|held|(open, )?with (the )?owner)\b/i.test(text)) return "owner";
  if (/^(apart|set aside|cut|a side project)\b/i.test(text)) return "apart";
  if (
    /^(planned|not started|proposed|approved|open|ready|waiting)\b/i.test(
      text,
    ) ||
    !text
  )
    return "planned";
  return "unknown";
}

/** Read the page's ordinary HTML without altering it or copying its markup into the chart. */
export function tasksFromTable(root: ParentNode): PlanTask[] {
  return Array.from(
    root.querySelectorAll<HTMLTableRowElement>("tr[data-needs]"),
    (row) => {
      const { id, dataset } = row;
      const state =
        dataset.state ?? row.querySelector("td.s")?.textContent.trim() ?? "";
      return {
        id,
        href: `#${encodeURIComponent(id)}`,
        pullRequest:
          row.querySelector("a[data-pr][href]")?.getAttribute("href") ??
          undefined,
        label:
          dataset.label ??
          row.querySelector("strong")?.textContent.trim() ??
          id,
        needs: dataset.needs?.trim().split(/\s+/).filter(Boolean),
        kind: dataset.kind,
        band: dataset.band,
        period: dataset.period ?? dataset.release,
        acceptanceCriteria: Array.from(
          row.querySelectorAll("[data-criteria] li"),
          (li) => li.textContent.trim(),
        ),
        duration:
          dataset.duration === undefined ? undefined : Number(dataset.duration),
        state: status(state),
        description: Array.from(row.cells)
          .filter(
            (cell) =>
              !cell.matches('.n, .kind, [data-title="Needs"], [data-criteria]'),
          )
          .map((cell) => {
            const copy = cell.cloneNode(true) as Element;
            for (const list of copy.querySelectorAll(
              "[data-criteria], a[data-pr]",
            ))
              list.remove();
            for (const br of copy.querySelectorAll("br")) br.replaceWith(" ");
            const title = copy.querySelector("strong");
            if (title && title.textContent.trim() === dataset.label)
              title.remove();
            const text = copy.textContent.trim();
            return text && cell.dataset.title
              ? cell.dataset.title + " · " + text
              : text;
          })
          .filter(Boolean)
          .join(" · "),
      };
    },
  );
}

/** Check the directed graph and compute a topological ordering before drawing anything. */
export function analysePlan(input: readonly PlanTask[]) {
  const invalid = (message: string) => ({
    tasks: [] as Task[],
    issues: [message],
    warnings: [] as string[],
    graph: undefined,
  });
  if (!Array.isArray(input)) return invalid("Expected a JSON array of tasks.");
  for (const [index, entry] of input.entries()) {
    if (
      !entry ||
      typeof entry !== "object" ||
      typeof entry.id !== "string" ||
      typeof entry.label !== "string"
    )
      return invalid(`Task ${index + 1} needs a string id and label.`);
    for (const key of [
      "kind",
      "band",
      "period",
      "description",
      "href",
      "pullRequest",
      "state",
    ]) {
      if (entry[key] !== undefined && typeof entry[key] !== "string")
        return invalid(`Task ${index + 1} needs a string for ${key}.`);
    }
    for (const key of ["needs", "acceptanceCriteria"]) {
      const values = entry[key];
      if (
        values !== undefined &&
        (!Array.isArray(values) || values.some((v) => typeof v !== "string"))
      )
        return invalid(`Task ${index + 1} needs a string array for ${key}.`);
    }
  }
  const issues: string[] = [];
  const tasks: Task[] = input.map((task) => ({
    ...task,
    band: task.band || "Work",
    period: task.period?.trim() || undefined,
    state: task.state === undefined ? "planned" : status(task.state),
    needs: [...new Set(task.needs)],
  }));
  const byId = new Map<string, Task>();
  const children = new Map<string, string[]>();
  for (const task of tasks) {
    if (!task.id?.trim() || !task.label?.trim())
      issues.push("Every task needs an ID and a title.");
    if (byId.has(task.id)) issues.push(`Duplicate task ID ${task.id}.`);
    if (
      task.duration !== undefined &&
      (!Number.isFinite(task.duration) || task.duration <= 0)
    )
      issues.push(`${task.id} needs a positive duration.`);
    byId.set(task.id, task);
    children.set(task.id, []);
  }
  // A linked ladder is one node. A need written ladder:id waits on a point
  // inside it, so it resolves to that node and the point is remembered.
  const warnings: string[] = [];
  const exits = new Map<string, Map<string, string[]>>();
  for (const task of tasks) {
    task.needs = [
      ...new Set(
        task.needs.map((id) => {
          const colon = id.indexOf(":");
          const name = id.slice(0, colon);
          if (byId.has(id) || colon < 1 || byId.get(name)?.kind !== "ladder")
            return id;
          const points = exits.get(name) ?? new Map<string, string[]>();
          const point = id.slice(colon + 1);
          points.set(point, [...(points.get(point) ?? []), task.id]);
          exits.set(name, points);
          return name;
        }),
      ),
    ];
  }
  for (const task of tasks) {
    if (task.kind !== "ladder") continue;
    const points = exits.get(task.id);
    if (points)
      task.description = [
        task.description,
        ...Array.from(
          points,
          ([point, waiting]) => `Left at ${point} for ${waiting.join(", ")}`,
        ),
      ]
        .filter(Boolean)
        .join(" · ");
    // One entry and one exit are recommended. More is drawn, and said.
    if (task.needs.length > 1)
      warnings.push(
        `The ${task.id} ladder is joined at ${task.needs.length} points (${task.needs.join(", ")}). One is recommended.`,
      );
    if ((points?.size ?? 0) > 1)
      warnings.push(
        `The ${task.id} ladder is left at ${points?.size} points (${[...(points?.keys() ?? [])].join(", ")}). One is recommended.`,
      );
  }
  for (const task of tasks) {
    for (const id of task.needs) {
      const after = children.get(id);
      if (after) after.push(task.id);
      else issues.push(`${task.id} needs missing task ${id}.`);
    }
  }
  if (issues.length) return { tasks, issues, warnings, graph: undefined };
  const ordered = tasks.filter((task) => !task.needs.length);
  const remaining = new Map(tasks.map((t) => [t.id, t.needs.length]));
  for (const task of ordered) {
    for (const next of children.get(task.id) ?? []) {
      const count = (remaining.get(next) ?? 0) - 1;
      remaining.set(next, count);
      const child = byId.get(next);
      if (count === 0 && child) ordered.push(child);
    }
  }
  if (ordered.length !== tasks.length) {
    const affected = tasks.filter((t) => remaining.get(t.id)).map((t) => t.id);
    issues.push(`A dependency cycle prevents ordering ${affected.join(", ")}.`);
    return { tasks, issues, warnings, graph: undefined };
  }

  const unfinished = (id: string) => byId.get(id)?.state !== "done";
  const progress = (task: Task): Progress =>
    task.state === "planned" && task.needs.some(unfinished)
      ? "waiting"
      : task.state;

  // A completed step cuts off upstream blockers. A diamond-shaped dependency counts once.
  const impact = new Map<string, Set<string>>();
  for (const task of [...ordered].reverse()) {
    const downstream = new Set<string>();
    for (const child of children.get(task.id) ?? []) {
      if (!unfinished(child)) continue;
      downstream.add(child);
      for (const id of impact.get(child) ?? []) downstream.add(id);
    }
    impact.set(task.id, downstream);
  }

  // Longest remaining chain. Reconstruct one deterministic path when durations tie.
  const cost = new Map<string, number>();
  const previous = new Map<string, string>();
  let total = 0;
  let end: string | undefined;
  for (const task of ordered) {
    if (!unfinished(task.id) || task.state === "apart") continue;
    let longest = 0;
    for (const id of task.needs) {
      const duration = cost.get(id) ?? 0;
      if (duration > longest) {
        longest = duration;
        previous.set(task.id, id);
      }
    }
    const finish = longest + (task.duration ?? 1);
    cost.set(task.id, finish);
    if (finish > total) {
      total = finish;
      end = task.id;
    }
  }
  const chain: string[] = [];
  for (let id = end; id !== undefined; id = previous.get(id)) chain.push(id);
  const critical = new Set(chain.reverse());
  return {
    tasks,
    issues,
    warnings,
    graph: { byId, children, ordered, impact, critical, total, progress },
  };
}

export type PlanGraph = NonNullable<ReturnType<typeof analysePlan>["graph"]>;
