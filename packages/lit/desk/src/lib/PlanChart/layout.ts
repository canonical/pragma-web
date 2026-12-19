import type { PlanGraph, Task } from "./plan.js";

const nodeWidth = 196;
const nodeHeight = 48;
const inset = 24;
// Rows and paired columns leave a gutter wide enough for a line to run down its middle.
const row = nodeHeight + 24;
const heading = 30;
// More than this many tasks at one step of one lane are set in two columns.
const tall = 2;
// Two columns of the same step sit close, so they read as one block.
const gap = 24;

interface Position {
  x: number;
  y: number;
  task: Task;
  level: number;
  /** Which column of its step the task sits in, and how many its lane uses there. */
  column: number;
  columns: number;
}

type Point = [x: number, y: number];

/** One smooth line through the points: straight stretches joined by rounded turns. */
function line(points: Point[], radius = 8) {
  const turns = points.filter(([x, y], i) => {
    const before = points[i - 1];
    const after = points[i + 1];
    if (!before) return true;
    if (before[0] === x && before[1] === y) return false;
    // A point on a straight stretch is not a turn.
    return !(
      after &&
      ((before[0] === x && after[0] === x) ||
        (before[1] === y && after[1] === y))
    );
  });
  const at = ([x, y]: Point) =>
    Math.round(x * 10) / 10 + " " + Math.round(y * 10) / 10;
  const towards = (from: Point, to: Point, by: number): Point => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [
      from[0] + ((to[0] - from[0]) * by) / length,
      from[1] + ((to[1] - from[1]) * by) / length,
    ];
  };
  let d = "M" + at(turns[0]);
  for (let i = 1; i < turns.length - 1; i++) {
    const [before, corner, after] = [turns[i - 1], turns[i], turns[i + 1]];
    const reach = Math.min(
      radius,
      Math.hypot(corner[0] - before[0], corner[1] - before[1]) / 2,
      Math.hypot(after[0] - corner[0], after[1] - corner[1]) / 2,
    );
    d +=
      " L" +
      at(towards(corner, before, reach)) +
      " Q" +
      at(corner) +
      " " +
      at(towards(corner, after, reach));
  }
  return d + " L" + at(turns[turns.length - 1]);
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
  let levels = 0;
  for (const task of graph.ordered) {
    if (!ids.has(task.id)) continue;
    let level = 0;
    for (const id of task.needs) {
      if (grouped && graph.byId.get(id)?.period !== task.period) continue;
      level = Math.max(level, (depth.get(id) ?? -1) + 1);
    }
    spans.set(task.period, Math.max(spans.get(task.period) ?? 0, level + 1));
    depth.set(task.id, level);
    levels = Math.max(levels, level + 1);
  }
  if (grouped) levels = 0;
  const spansOf = periods.map((period) => {
    const start = levels;
    levels += spans.get(period) ?? 1;
    const tasks = visible.filter((t) => t.period === period);
    for (const task of tasks)
      depth.set(task.id, start + (depth.get(task.id) ?? 0));
    return { period, start, end: levels, count: tasks.length };
  });

  // A step is as wide as its fullest lane needs: one column, or two for a tall pile.
  const bands = [...new Set(visible.map((t) => t.band))];
  const pile = new Map<string, number>();
  const key = (band: string, level: number) => band + "\n" + level;
  for (const task of visible) {
    const at = key(task.band, depth.get(task.id) ?? 0);
    pile.set(at, (pile.get(at) ?? 0) + 1);
  }
  const split = (band: string, level: number) =>
    (pile.get(key(band, level)) ?? 0) > tall ? 2 : 1;
  const left: number[] = [0];
  const widths: number[] = [];
  for (let level = 0; level < levels; level++) {
    const columns = Math.max(1, ...bands.map((band) => split(band, level)));
    widths.push(columns * nodeWidth + (columns - 1) * gap);
    left.push(left[level] + widths[level] + 2 * inset);
  }
  const groups = spansOf.map(({ period, start, end, count }) => ({
    period: period ?? "Unscheduled",
    left: left[start],
    width: left[end] - left[start],
    count,
  }));

  // Keep the period row outside the node coordinate system. Toggling a
  // heading alone should never invalidate every node and dependency path.
  const headerHeight = grouped ? heading : 0;
  let height = 0;
  const nodes = new Map<string, Position>();
  const lanes = bands.map((band) => {
    const placed = new Map<number, number>();
    const tasks = visible.filter((t) => t.band === band);
    const top = height;
    let rows = 1;
    for (const task of tasks) {
      const level = depth.get(task.id) ?? 0;
      const index = placed.get(level) ?? 0;
      placed.set(level, index + 1);
      const columns = split(band, level);
      // Fill the first column from the top, then the second.
      const deep = Math.ceil((pile.get(key(band, level)) ?? 1) / columns);
      const column = Math.floor(index / deep);
      rows = Math.max(rows, deep);
      nodes.set(task.id, {
        x: inset + left[level] + column * (nodeWidth + gap),
        y: top + heading + (index % deep) * row,
        task,
        level,
        column,
        columns,
      });
    }
    height += heading + rows * row;
    return { band, top, tasks };
  });
  const width = Math.max(0, left[levels] ?? 0);

  // Each task keeps a channel of its own in the gutter after its step, and one
  // in the gutter before it, so lines from different tasks run side by side.
  const slot = (position: Position) =>
    8 + 5 * (Math.round(position.y / row) % 4);
  const after = (level: number) => inset + left[level] + widths[level];
  const before = (level: number) => inset + left[level];
  const links: { from: string; to: string; d: string }[] = [];
  for (const target of nodes.values()) {
    const sources = target.task.needs
      .map((id) => nodes.get(id))
      .filter((source): source is Position => !!source)
      .sort((a, b) => a.y - b.y);
    sources.forEach((source, index) => {
      const x = source.x + nodeWidth;
      const y = source.y + nodeHeight / 2;
      const tx = target.x;
      // Several lines into one task arrive at ports of their own.
      const spread = Math.min(4, 20 / Math.max(1, sources.length - 1));
      const ty =
        target.y + nodeHeight / 2 + (index - (sources.length - 1) / 2) * spread;
      const last = source.column === source.columns - 1;
      const out = after(source.level) + slot(source);
      const into = before(target.level) - slot(target);
      const points: Point[] = [[x, y]];
      if (last && target.level === source.level + 1 && target.column === 0) {
        // The next step: across the gutter in one move.
        points.push([out, y], [out, ty]);
      } else {
        // Further away: along the gutter under the source's row, clear of every task.
        const under = source.y + nodeHeight + 8 + 4 * (source.level % 3);
        const down = last ? out : x + gap / 2;
        points.push([down, y], [down, under], [into, under]);
        if (target.column === 0) points.push([into, ty]);
        else {
          // Into the second column of a step: over its row, then down beside it.
          const over = target.y - 12;
          points.push([into, over], [tx - gap / 2, over], [tx - gap / 2, ty]);
        }
      }
      points.push([tx - 5, ty]);
      links.push({ from: source.task.id, to: target.task.id, d: line(points) });
    });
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
