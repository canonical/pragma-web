import { UNSCHEDULED } from "./constants.js";
import type { PlanGraph, Task } from "./plan.js";

/**
 * Give every task its step: one more than the latest step of anything it
 * needs. Steps count from zero, in one row over all periods. Grouping by
 * period restarts the count inside each period, so there a need from another
 * period does not count. A need that is not among `tasks` never counts.
 *
 * @returns `steps` maps each task's id to its step, counted from zero over
 * all periods. `periods` is empty unless the tasks are grouped by period;
 * otherwise it lists each period with its task `count` and the steps it
 * spans, from `start` up to but not including `end`. Numeric versions are
 * ordered by segment, other names by first appearance, and tasks without a
 * period come last as "Unscheduled". `count` is the number of steps in all.
 */
export default function assignSteps(
  graph: PlanGraph,
  tasks: readonly Task[],
  byPeriod = false,
) {
  const ids = new Set(tasks.map((t) => t.id));
  const steps = new Map<string, number>();
  const grouped = byPeriod && tasks.some((t) => t.period);
  const names = grouped ? [...new Set(tasks.map((t) => t.period))] : [];
  // Array.sort moves undefined (unscheduled) to the end.
  const numeric = names.every((p) => !p || /^v?\d+(?:\.\d+)*$/.test(p));
  names.sort((a, b) =>
    numeric && a && b ? a.localeCompare(b, "en", { numeric: true }) : 0,
  );
  const spans = new Map<string | undefined, number>();
  let count = 0;
  for (const task of graph.ordered) {
    if (!ids.has(task.id)) continue;
    let step = 0;
    for (const id of task.needs) {
      if (grouped && graph.byId.get(id)?.period !== task.period) continue;
      step = Math.max(step, (steps.get(id) ?? -1) + 1);
    }
    spans.set(task.period, Math.max(spans.get(task.period) ?? 0, step + 1));
    steps.set(task.id, step);
    count = Math.max(count, step + 1);
  }
  if (grouped) count = 0;
  const periods = names.map((period) => {
    const start = count;
    count += spans.get(period) ?? 1;
    const members = tasks.filter((t) => t.period === period);
    for (const task of members)
      steps.set(task.id, start + (steps.get(task.id) ?? 0));
    return {
      period: period ?? UNSCHEDULED,
      start,
      end: count,
      count: members.length,
    };
  });
  return { steps, periods, count };
}
