import type { PlanGraph, Task } from "./plan.js";

const nodeWidth = 196;
const nodeHeight = 48;
const inset = 24;
// Rows and paired columns leave a gutter wide enough for a line to run down its middle.
const row = nodeHeight + 24;
const heading = 30;
// More than this many tasks at one step of one lane are set in two columns.
const tall = 2;
// Under each lane runs a channel for the lines that go further than the next step.
const bus = 20;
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
  /** Where the channel under its lane runs. */
  under: number;
  /** The top of its lane, and how many rows the lane has. */
  top: number;
  rows: number;
}

type Point = [x: number, y: number];

/** The points where a route starts, turns and ends: repeats and points on a straight stretch are dropped. */
function bends(points: Point[]) {
  return points.filter(([x, y], i) => {
    const before = points[i - 1];
    const after = points[i + 1];
    if (!before) return true;
    if (before[0] === x && before[1] === y) return false;
    return !(
      after &&
      ((before[0] === x && after[0] === x) ||
        (before[1] === y && after[1] === y))
    );
  });
}

/** One smooth line through its bends: straight stretches joined by rounded turns. */
function line(turns: Point[], radius = 8) {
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

  // Every lane has a grid of places at each step: one or two columns, and as
  // many rows as its fullest step needs. A task starts in the given order.
  interface Place {
    task: Task;
    level: number;
    top: number;
    columns: number;
    rows: number;
    column: number;
    row: number;
    /** Where the lane's channel for long lines runs. */
    under: number;
  }
  const places = new Map<string, Place>();
  const piles: string[][] = [];
  const lanes = bands.map((band) => {
    const tasks = visible.filter((t) => t.band === band);
    const top = height;
    const steps = new Map<number, Task[]>();
    for (const task of tasks) {
      const level = depth.get(task.id) ?? 0;
      steps.set(level, [...(steps.get(level) ?? []), task]);
    }
    const deep = (level: number) =>
      Math.ceil((steps.get(level)?.length ?? 1) / split(band, level));
    const rows = Math.max(1, ...[...steps.keys()].map(deep));
    // In a step of two columns the first column sits half a row lower, like
    // bricks, so every task faces a clear way through to its neighbours.
    const bricks = [...steps.keys()].some((level) => split(band, level) === 2);
    const under = top + heading + rows * row + (bricks ? row / 2 : 0) + bus / 2;
    for (const [level, pile] of steps) {
      const columns = split(band, level);
      pile.forEach((task, index) => {
        places.set(task.id, {
          task,
          level,
          top,
          columns,
          rows,
          column: Math.floor(index / deep(level)),
          row: index % deep(level),
          under,
        });
      });
      piles.push(pile.map((task) => task.id));
    }
    height = under + bus / 2;
    return { band, top, tasks };
  });
  const width = Math.max(0, left[levels] ?? 0);

  const position = (place: Place): Position => ({
    x: inset + left[place.level] + place.column * (nodeWidth + gap),
    y:
      place.top +
      heading +
      place.row * row +
      (place.columns === 2 && place.column === 0 ? row / 2 : 0),
    task: place.task,
    level: place.level,
    column: place.column,
    columns: place.columns,
    under: place.under,
    top: place.top,
    rows: place.rows,
  });

  // Each task keeps a channel of its own in the gutter after its step, and one
  // in the gutter before it, so lines from different tasks run side by side.
  const slot = (at: Position) => 8 + 5 * (Math.round(at.y / row) % 4);
  const after = (level: number) => inset + left[level] + widths[level];
  const before = (level: number) => inset + left[level];
  const route = () => {
    const routes: { from: string; to: string; points: Point[] }[] = [];
    for (const place of places.values()) {
      const target = position(place);
      const sources = place.task.needs
        .map((id) => places.get(id))
        .filter((source): source is Place => !!source)
        .map(position)
        .sort((a, b) => a.y - b.y);
      sources.forEach((source) => {
        const x = source.x + nodeWidth;
        const y = source.y + nodeHeight / 2;
        const tx = target.x;
        // Every line into a task arrives at the middle of its edge, so the
        // arrowheads sit at one height.
        const ty = target.y + nodeHeight / 2;
        const out = after(source.level) + slot(source);
        const into = before(target.level) - slot(target);
        const points: Point[] = [[x, y]];
        if (target.level === source.level + 1) {
          // The next step: across the gutter in one move. Bricks leave a
          // clear way through a step of two columns at every task's height.
          points.push([out, y], [out, ty]);
        } else {
          // Further away: along the nearest clear way through the source's
          // lane. Over the lane's first row and under its last are always
          // clear. Between two rows is clear unless a step on the way is set
          // in two columns, whose bricks stand in it.
          const bricks = Array.from(
            { length: target.level - source.level - 1 },
            (_, i) => split(source.task.band, source.level + 1 + i),
          ).includes(2);
          const ways = [
            source.top + heading - 12,
            ...(bricks
              ? []
              : Array.from(
                  { length: source.rows },
                  (_, line) =>
                    source.top + heading + line * row + nodeHeight + 12,
                )),
            source.under,
          ];
          const far = (way: number) => Math.abs(y - way) + Math.abs(ty - way);
          const along =
            ways.reduce((near, way) => (far(way) < far(near) ? way : near)) +
            3 * ((source.level % 3) - 1);
          points.push([out, y], [out, along], [into, along], [into, ty]);
        }
        points.push([tx - 5, ty]);
        routes.push({
          from: source.task.id,
          to: place.task.id,
          points: bends(points),
        });
      });
    }
    return routes;
  };

  // Move tasks within their step to where the lines turn least: a task level
  // with what it joins needs no turn at all. Turns count first, then how far
  // the lines travel up and down.
  const cost = () =>
    route().reduce(
      (sum, { points }) =>
        sum +
        (points.length - 2) * 1000 +
        Math.abs(points[points.length - 1][1] - points[0][1]) / row,
      0,
    );
  let best = cost();
  for (let pass = 0; pass < 3; pass++) {
    let improved = false;
    for (const pile of piles) {
      const first = places.get(pile[0]);
      if (!first || first.columns * first.rows < 2) continue;
      for (const id of pile) {
        const place = places.get(id);
        if (!place) continue;
        for (let column = 0; column < first.columns; column++)
          for (let line = 0; line < first.rows; line++) {
            if (column === place.column && line === place.row) continue;
            const other = pile
              .map((otherId) => places.get(otherId))
              .find((p) => p && p.column === column && p.row === line);
            const from = { column: place.column, row: place.row };
            Object.assign(place, { column, row: line });
            if (other) Object.assign(other, from);
            const next = cost();
            if (next < best - 1e-6) {
              best = next;
              improved = true;
            } else {
              Object.assign(place, from);
              if (other) Object.assign(other, { column, row: line });
            }
          }
      }
    }
    if (!improved) break;
  }

  const nodes = new Map<string, Position>();
  for (const place of places.values())
    nodes.set(place.task.id, position(place));
  const links = route().map(({ from, to, points }) => ({
    from,
    to,
    d: line(points),
  }));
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
