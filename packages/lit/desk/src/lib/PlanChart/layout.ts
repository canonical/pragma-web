import type { PlanGraph, Task } from "./plan.js";

const nodeWidth = 196;
const nodeHeight = 48;
const inset = 24;
const column = nodeWidth + 2 * inset;
const row = nodeHeight + 16;
const heading = 30;

interface Position {
  x: number;
  y: number;
  task: Task;
}

/** Lay out each workstream separately while keeping dependency levels aligned. */
export default function layout(
  graph: PlanGraph,
  visible: Task[],
  byPeriod = false,
) {
  const ids = new Set(visible.map((t) => t.id));
  const depth = new Map<string, number>();
  const grouped = byPeriod && visible.some((t) => t.period);
  const periods = grouped ? [...new Set(visible.map((t) => t.period))] : [];
  // Array.sort moves undefined (unscheduled) to the end.
  const numeric = periods.every((p) => !p || /^v?\d+(?:\.\d+)*$/.test(p));
  periods.sort((a, b) =>
    numeric && a && b ? a.localeCompare(b, "en", { numeric: true }) : 0,
  );
  const spans = new Map<string | undefined, number>();
  let columns = 0;
  for (const task of graph.ordered) {
    if (!ids.has(task.id)) continue;
    let level = 0;
    for (const id of task.needs) {
      if (grouped && graph.byId.get(id)?.period !== task.period) continue;
      level = Math.max(level, (depth.get(id) ?? -1) + 1);
    }
    spans.set(task.period, Math.max(spans.get(task.period) ?? 0, level + 1));
    depth.set(task.id, level);
    columns = Math.max(columns, level + 1);
  }
  if (grouped) columns = 0;
  const groups = periods.map((period) => {
    const start = columns;
    columns += spans.get(period) ?? 1;
    const tasks = visible.filter((t) => t.period === period);
    for (const task of tasks)
      depth.set(task.id, start + (depth.get(task.id) ?? 0));
    return {
      period: period ?? "Unscheduled",
      left: start * column,
      width: (columns - start) * column,
      count: tasks.length,
    };
  });
  // Keep the period row outside the node coordinate system. Toggling a
  // heading alone should never invalidate every node and dependency path.
  const headerHeight = grouped ? heading : 0;
  let height = 0;
  const nodes = new Map<string, Position>();
  const lanes = [...new Set(visible.map((t) => t.band))].map((band) => {
    const counts = new Map<number, number>();
    const tasks = visible.filter((t) => t.band === band);
    const top = height;
    for (const task of tasks) {
      const level = depth.get(task.id) ?? 0;
      const offset = counts.get(level) ?? 0;
      counts.set(level, offset + 1);
      nodes.set(task.id, {
        x: inset + level * column,
        y: top + heading + offset * row,
        task,
      });
    }
    height += heading + Math.max(...counts.values()) * row;
    return { band, top, tasks };
  });
  const width = Math.max(0, columns * column);
  const links = [];
  for (const target of nodes.values()) {
    for (const id of target.task.needs) {
      const source = nodes.get(id);
      if (!source) continue;
      const x = source.x + nodeWidth;
      const y = source.y + nodeHeight / 2;
      const tx = target.x;
      const ty = target.y + nodeHeight / 2;
      // Long edges travel in the gutter beneath their source row, clear of intervening tasks.
      const d =
        tx > x && tx - x <= inset * 2
          ? "M" +
            x +
            " " +
            y +
            " C" +
            (x + 24) +
            " " +
            y +
            " " +
            (tx - 24) +
            " " +
            ty +
            " " +
            (tx - 5) +
            " " +
            ty
          : "M" +
            x +
            " " +
            y +
            " h12 V" +
            (source.y + (row + nodeHeight) / 2) +
            " H" +
            (tx - 12) +
            " V" +
            ty +
            " H" +
            (tx - 5);
      links.push({ from: id, to: target.task.id, d });
    }
  }
  return {
    nodes,
    lanes,
    links,
    width,
    height,
    groups,
    headerHeight,
    nodeWidth,
    nodeHeight,
  };
}
