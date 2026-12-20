import type { Task } from "./plan.js";

interface Group {
  kind: "group";
  path: string[];
  key: string;
  count: number;
  children: Map<string, Group | Band>;
}
interface Band {
  kind: "band";
  key: string;
  band: string;
  indent: number;
  tasks: Task[];
}

/** Keep path segments literal, even if a name includes a slash. */
export function ancestors(task: Task) {
  const groups = task.groups ?? [];
  return groups.map((_, i) => groups.slice(0, i + 1));
}

export function bandLabel(task: Task) {
  return [...(task.groups ?? []), task.band].join(" / ");
}

/** Merge paths from separate graphs in first-seen order. A band and a group may share a name. */
export function bandRows(tasks: Task[], folded: ReadonlySet<string>) {
  const root = new Map<string, Group | Band>();
  for (const task of tasks) {
    let children = root;
    for (const path of ancestors(task)) {
      const key = JSON.stringify(path);
      let group = children.get(key);
      if (group?.kind !== "group") {
        group = { kind: "group", path, key, count: 0, children: new Map() };
        children.set(key, group);
      }
      group.count++;
      children = group.children;
    }
    const key = JSON.stringify([...(task.groups ?? []), task.band]);
    const id = "band:" + key;
    let lane = children.get(id);
    if (lane?.kind !== "band") {
      lane = {
        kind: "band",
        key,
        band: task.band,
        indent: task.groups?.length ?? 0,
        tasks: [],
      };
      children.set(id, lane);
    }
    lane.tasks.push(task);
  }
  const rows: (Group | Band)[] = [];
  function visit(children: Map<string, Group | Band>) {
    for (const row of children.values()) {
      rows.push(row);
      if (row.kind === "group" && !folded.has(row.key)) visit(row.children);
    }
  }
  visit(root);
  return rows;
}
