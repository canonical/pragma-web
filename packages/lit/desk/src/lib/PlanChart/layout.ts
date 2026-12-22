import { bandRows } from "./bands.js";
import { HEADING_HEIGHT } from "./constants.js";
import type { PlanGraph, Task } from "./plan.js";

/**
 * The sizes the layout works with. Everything else follows from the rules
 * written beside the code below.
 */
const frame = {
  nodeWidth: 196,
  nodeHeight: 48,
  /** From the top of one row to the top of the next. */
  row: 72,
  /** The strip at the top of a lane, where its name sits. */
  heading: HEADING_HEIGHT,
  /** The row of period names over the plot. */
  header: 34,
  /** Between the two columns of a step. */
  gap: 24,
  /** A step with more tasks than this in one lane is set in two columns. */
  tall: 2,
  /** A line runs straight at least this far out of a task and into one. */
  lead: 24,
  /** Lines of different tasks keep at least this far apart where they run side by side. */
  apart: 8,
  /** The strip under a lane's last row, where lines may run. */
  under: 20,
};
const { nodeWidth, nodeHeight, row, heading, gap, tall, lead, apart } = frame;

/**
 * What a line costs: a turn first, then each pixel it climbs. The way a line
 * takes is the clear way that costs least.
 */
const price = { turn: 1000, climb: 1 };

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

/** The points where a route starts, turns and ends: repeats and points on a straight stretch are dropped. */
function bends(points: Point[]) {
  const kept: Point[] = [];
  for (const point of points) {
    const last = kept[kept.length - 1];
    if (last && last[0] === point[0] && last[1] === point[1]) continue;
    const before = kept[kept.length - 2];
    // The last point kept lies on a straight stretch once the next continues it.
    if (
      last &&
      before &&
      ((before[0] === last[0] && last[0] === point[0]) ||
        (before[1] === last[1] && last[1] === point[1]))
    )
      kept.pop();
    kept.push(point);
  }
  return kept;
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

/** Give each stretch the first track that is free over its whole length. */
function tracks<T extends { from: number; to: number }>(stretches: T[]) {
  const taken: number[] = [];
  const result = new Map<T, number>();
  for (const stretch of [...stretches].sort((a, b) => a.from - b.from)) {
    let track = taken.findIndex((end) => end + apart <= stretch.from);
    if (track < 0) track = taken.length;
    taken[track] = stretch.to;
    result.set(stretch, track);
  }
  return { of: (stretch: T) => result.get(stretch) ?? 0, count: taken.length };
}

/**
 * Lay out a plan. A task's place is decided in this order:
 *
 * 1. Its lane is its band.
 * 2. Its step is one more than the latest step of anything it needs.
 * 3. Its step has one column, or two set like bricks when the lane has more
 *    than two tasks there.
 * 4. Within that shape it starts level with what it needs, and moves only
 *    when moving saves a turn.
 *
 * Every line follows one rule: out along its own row, one change of row in
 * the gutter after its step, along one clear way, one change of row in the
 * gutter before its target, and in along the target's row.
 */
export default function layout(
  graph: PlanGraph,
  visible: Task[],
  byPeriod = false,
  folded: ReadonlySet<string> = new Set(),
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
  // Fold only after calculating steps and periods, so hidden prerequisites still count.
  const entries = bandRows(visible, folded);
  const bands = entries.filter((entry) => entry.kind === "band");
  const pile = new Map<string, number>();
  const key = (band: string, level: number) => band + "\n" + level;
  for (const band of bands)
    for (const task of band.tasks) {
      const at = key(band.key, depth.get(task.id) ?? 0);
      pile.set(at, (pile.get(at) ?? 0) + 1);
    }
  const split = (band: string, level: number) =>
    (pile.get(key(band, level)) ?? 0) > tall ? 2 : 1;
  const widths: number[] = [];
  for (let level = 0; level < levels; level++) {
    const columns = Math.max(1, ...bands.map((band) => split(band.key, level)));
    widths.push(columns * nodeWidth + (columns - 1) * gap);
  }

  // Every lane has a grid of places at each step: one or two columns, and as
  // many rows as its fullest step needs. In a step of two columns the first
  // column sits half a row lower, like bricks, so every task faces a clear
  // way through to the steps beside it.
  interface Place {
    task: Task;
    level: number;
    lane: Lane;
    columns: number;
    column: number;
    row: number;
  }
  interface Lane {
    band: string;
    indent: number;
    top: number;
    rows: number;
    tasks: Task[];
    /** The ways through the lane that no row occupies: over, between and under. */
    ways: number[];
  }
  const places = new Map<string, Place>();
  const piles: Place[][] = [];
  const height = (place: {
    lane: Lane;
    columns: number;
    column: number;
    row: number;
  }) =>
    place.lane.top +
    heading +
    place.row * row +
    (place.columns === 2 && place.column === 0 ? row / 2 : 0);
  let bottom = 0;
  const lanes: Lane[] = [];
  const sections: {
    key: string;
    path: string[];
    count: number;
    top: number;
  }[] = [];
  for (const entry of entries) {
    if (entry.kind === "group") {
      const { key, path, count } = entry;
      sections.push({ key, path, count, top: bottom });
      bottom += heading;
      continue;
    }
    const { key: band, tasks } = entry;
    const steps = new Map<number, Task[]>();
    for (const task of tasks) {
      const level = depth.get(task.id) ?? 0;
      steps.set(level, [...(steps.get(level) ?? []), task]);
    }
    const order = [...steps.keys()].sort((a, b) => a - b);
    const rows = Math.max(
      1,
      ...order.map((level) =>
        Math.ceil((steps.get(level)?.length ?? 1) / split(band, level)),
      ),
    );
    const bricks = order.some((level) => split(band, level) === 2);
    const top = bottom;
    const floor = top + heading + rows * row + (bricks ? row / 2 : 0);
    const lane: Lane = {
      band: entry.band,
      indent: entry.indent,
      top,
      rows,
      tasks,
      ways: [
        top + heading - 12,
        ...Array.from(
          { length: rows },
          (_, index) => top + heading + index * row + nodeHeight + 12,
        ),
        floor + frame.under / 2,
      ],
    };
    bottom = floor + frame.under;

    // Starting places, step by step in the given order. A task takes the free
    // place nearest to level with what it needs in its lane. A task that
    // needs nothing there takes the first free place from the top.
    for (const level of order) {
      const columns = split(band, level);
      const free = Array.from({ length: columns * rows }, (_, index) => ({
        column: columns === 2 ? 1 - (index % 2) : 0,
        row: Math.floor(index / columns),
      }));
      const group: Place[] = [];
      for (const task of steps.get(level) ?? []) {
        const near = task.needs
          .map((id) => places.get(id))
          .filter((place): place is Place => place?.lane === lane)
          .map(height);
        const wish = near.length
          ? near.reduce((sum, value) => sum + value, 0) / near.length
          : undefined;
        const at = (spot: { column: number; row: number }) =>
          height({ lane, columns, ...spot });
        let pick = 0;
        if (wish !== undefined)
          free.forEach((spot, index) => {
            if (Math.abs(at(spot) - wish) < Math.abs(at(free[pick]) - wish))
              pick = index;
          });
        const [spot] = free.splice(pick, 1);
        const place = { task, level, lane, columns, ...spot };
        places.set(task.id, place);
        group.push(place);
      }
      piles.push(group);
    }
    lanes.push(lane);
  }

  // The way a line takes. A way is a height at which the line can run from
  // the gutter after its step to the gutter before its target with no task
  // standing in it: its own row, the target's row, or a way through either
  // lane. The target's row comes first, so of two ways that cost the same the
  // line turns early and arrives straight.
  const edges = [...places.values()].flatMap((target) =>
    target.task.needs
      .map((id) => places.get(id))
      .filter((source): source is Place => !!source)
      .map((source) => ({ source, target })),
  );
  const choose = () => {
    const standing = new Map<number, number[]>();
    for (const place of places.values())
      standing.set(place.level, [
        ...(standing.get(place.level) ?? []),
        height(place),
      ]);
    return edges.map(({ source, target }) => {
      const y = height(source) + nodeHeight / 2;
      const ty = height(target) + nodeHeight / 2;
      const clear = (way: number) => {
        for (let level = source.level + 1; level < target.level; level++)
          for (const top of standing.get(level) ?? [])
            if (way > top - 6 && way < top + nodeHeight + 6) return false;
        return true;
      };
      // To the next step nothing stands between, and no way costs less than
      // the target's own row.
      const ways =
        target.level === source.level + 1
          ? [ty]
          : [ty, y, ...source.lane.ways, ...target.lane.ways].filter(clear);
      let along = ty;
      let least = Number.POSITIVE_INFINITY;
      let turns = 0;
      for (const way of ways) {
        const bent = (way === y ? 0 : 2) + (way === ty ? 0 : 2);
        const worth =
          bent * price.turn +
          (Math.abs(y - way) + Math.abs(ty - way)) * price.climb;
        if (worth < least) {
          least = worth;
          along = way;
          turns = bent;
        }
      }
      return { source, target, y, ty, along, turns };
    });
  };

  // A task moves from its starting place only when moving saves a turn
  // somewhere in the chart. Otherwise the given order stands.
  const turns = () => choose().reduce((sum, edge) => sum + edge.turns, 0);
  let fewest = turns();
  for (let pass = 0; pass < 3 && fewest > 0; pass++) {
    let improved = false;
    for (const group of piles) {
      const { columns, lane } = group[0];
      if (columns * lane.rows < 2) continue;
      for (const place of group)
        for (let column = 0; column < columns; column++)
          for (let line = 0; line < lane.rows; line++) {
            if (column === place.column && line === place.row) continue;
            const other = group.find(
              (p) => p.column === column && p.row === line,
            );
            const from = { column: place.column, row: place.row };
            Object.assign(place, { column, row: line });
            if (other) Object.assign(other, from);
            const next = turns();
            if (next < fewest) {
              fewest = next;
              improved = true;
            } else {
              Object.assign(place, from);
              if (other) Object.assign(other, { column, row: line });
            }
          }
    }
    if (!improved) break;
  }

  // Lines from one task leave as one trunk and fork where they part. Lines
  // into one task share one stem. In each gutter every trunk and stem takes
  // the first track that is free over the heights it covers, so lines of
  // different tasks never run closer than they may, and the gutter is as wide
  // as its tracks need.
  const chosen = choose();
  interface Run {
    gutter: number;
    id: string;
    stem: boolean;
    from: number;
    to: number;
    /** The heights at which a line comes into the run from the left, and at which one leaves it to the right. */
    enters: Set<number>;
    exits: Set<number>;
    track: number;
  }
  const runs: Run[] = [];
  const trunks = new Map<string, Run>();
  const stems = new Map<string, Run>();
  const extend = (
    stem: boolean,
    gutter: number,
    id: string,
    enter: number,
    exit: number,
  ) => {
    const known = stem ? stems : trunks;
    let found = known.get(id);
    if (!found) {
      found = {
        gutter,
        id,
        stem,
        from: enter,
        to: enter,
        enters: new Set(),
        exits: new Set(),
        track: 0,
      };
      known.set(id, found);
      runs.push(found);
    }
    found.enters.add(enter);
    found.exits.add(exit);
    found.from = Math.min(found.from, enter, exit);
    found.to = Math.max(found.to, enter, exit);
  };
  for (const { source, target, y, ty, along } of chosen) {
    if (along !== y) extend(false, source.level, source.task.id, y, along);
    if (along !== ty) extend(true, target.level - 1, target.task.id, along, ty);
  }
  // On one row a line forks off before another joins: a run that a line
  // enters at some height stands left of a run that a line leaves at that
  // height. Otherwise the two corners would read as one line passing through.
  const forks = (a: Run, b: Run) =>
    a !== b && [...a.enters].some((height) => b.exits.has(height));
  // Failing that, a trunk stands left of a stem it shares heights with, so
  // neither crosses the other.
  const leftOf = (a: Run, b: Run) =>
    forks(a, b) ||
    (!a.stem && b.stem && a.from <= b.to && b.from <= a.to && !forks(b, a));
  const left: number[] = [0];
  const trunkAt = new Map<string, number>();
  const stemAt = new Map<string, number>();
  for (let level = 0; level < levels; level++) {
    const waiting = runs
      .filter((r) => r.gutter === level)
      .sort((a, b) => Number(a.stem) - Number(b.stem) || a.from - b.from);
    const placed: Run[] = [];
    let count = 1;
    while (waiting.length) {
      // Next comes the first run that no run still waiting must stand left of.
      let index = waiting.findIndex(
        (r) => !waiting.some((other) => leftOf(other, r)),
      );
      if (index < 0) index = 0;
      const [next] = waiting.splice(index, 1);
      let track = 0;
      for (const other of placed)
        if (leftOf(other, next)) track = Math.max(track, other.track + 1);
      const taken = (at: number) =>
        placed.some(
          (other) =>
            other.track === at &&
            other.from < next.to + apart &&
            next.from < other.to + apart,
        );
      while (taken(track)) track++;
      next.track = track;
      placed.push(next);
      count = Math.max(count, track + 1);
    }
    const start = left[level] + lead + widths[level];
    for (const r of placed)
      (r.stem ? stemAt : trunkAt).set(r.id, start + lead + apart * r.track);
    left.push(start + lead + apart * (count - 1));
  }
  const width = Math.max(0, left[levels] ?? 0);
  const position = (place: Place): Position => ({
    x: lead + left[place.level] + place.column * (nodeWidth + gap),
    y: height(place),
    task: place.task,
    level: place.level,
    column: place.column,
    columns: place.columns,
  });

  // Lines of different tasks along the same way through a lane take tracks of
  // their own as well, spread about the middle of that way.
  const through = new Map<number, { from: number; to: number; id: string }[]>();
  for (const { source, target, y, ty, along } of chosen) {
    if (along === y || along === ty) continue;
    const list = through.get(along) ?? [];
    const mine = list.find((r) => r.id === source.task.id);
    const from = trunkAt.get(source.task.id) ?? 0;
    const to = stemAt.get(target.task.id) ?? 0;
    if (mine) {
      mine.from = Math.min(mine.from, from);
      mine.to = Math.max(mine.to, to);
    } else list.push({ from, to, id: source.task.id });
    through.set(along, list);
  }
  const offset = new Map<string, number>();
  for (const [way, list] of through) {
    const taken = tracks(list);
    for (const r of list)
      offset.set(
        way + "\n" + r.id,
        Math.max(-8, Math.min(8, (taken.of(r) - (taken.count - 1) / 2) * 6)),
      );
  }

  // Each heading strip above a height moves it down by the strip's extra room.
  const strips = [...sections, ...lanes]
    .map(({ top }) => top)
    .sort((a, b) => a - b);
  const countStripsAbove = (y: number) =>
    strips.filter((top) => top < y).length;

  const nodes = new Map<string, Position>();
  for (const place of places.values())
    nodes.set(place.task.id, position(place));
  const links = chosen.map(({ source, target, y, ty, along }) => {
    const x = (nodes.get(source.task.id)?.x ?? 0) + nodeWidth;
    const tx = nodes.get(target.task.id)?.x ?? 0;
    const way = along + (offset.get(along + "\n" + source.task.id) ?? 0);
    const out = trunkAt.get(source.task.id) ?? x + lead;
    const into = stemAt.get(target.task.id) ?? tx - lead;
    const points: Point[] = [
      [x, y],
      [out, y],
      [out, way],
      [into, way],
      [into, ty],
      [tx - 5, ty],
    ];
    /** The line once every heading strip has this much extra room. */
    const draw = (room: number) =>
      line(bends(points.map(([x, y]) => [x, y + countStripsAbove(y) * room])));
    return { from: source.task.id, to: target.task.id, d: draw(0), draw };
  });
  const groups = spansOf.map(({ period, start, end, count }) => ({
    period: period ?? "Unscheduled",
    left: left[start],
    width: left[end] - left[start],
    count,
  }));
  return {
    nodes,
    sections,
    lanes: lanes.map(({ band, indent, top, tasks }) => ({
      band,
      indent,
      top,
      tasks,
    })),
    strips,
    countStripsAbove,
    links,
    width,
    height: bottom,
    groups,
    // Keep the period row outside the node coordinate system. Toggling a
    // heading alone should never invalidate every node and dependency path.
    headerHeight: grouped ? frame.header : 0,
    heading,
    nodeWidth,
    nodeHeight,
  };
}
