import { describe, expect, it } from "vitest";
import assignSteps from "./assignSteps.js";
import { analysePlan } from "./plan.js";
import type { PlanTask } from "./types.js";

const plan: PlanTask[] = [
  { id: "A", label: "Agree" },
  { id: "B", label: "Prototype", needs: ["A"] },
  { id: "C", label: "Show the flow", needs: ["B"] },
  { id: "D", label: "Publish notes", needs: ["A"] },
  { id: "E", label: "Launch", needs: ["C", "D"] },
];

function analyse(periods: (string | undefined)[] = []) {
  const { graph, tasks } = analysePlan(
    plan.map((task, i) => ({ ...task, period: periods[i] })),
  );
  if (!graph) throw new Error("No graph");
  return { graph, tasks };
}

describe("assignSteps", () => {
  it("puts a task one step after the latest task it needs", () => {
    const { graph, tasks } = analyse();
    const { steps } = assignSteps(graph, tasks);
    expect(Object.fromEntries(steps)).toEqual({ A: 0, B: 1, C: 2, D: 1, E: 3 });
  });
  it("counts the steps in all", () => {
    const { graph, tasks } = analyse();
    expect(assignSteps(graph, tasks).count).toBe(4);
    expect(assignSteps(graph, tasks.slice(0, 2)).count).toBe(2);
    expect(assignSteps(graph, []).count).toBe(0);
  });
  it("never counts a need that is not among the tasks", () => {
    const { graph, tasks } = analyse();
    const { steps, count } = assignSteps(
      graph,
      tasks.filter((task) => task.id !== "B"),
    );
    // C needs only B, which is left out, so it starts the row.
    expect(Object.fromEntries(steps)).toEqual({ A: 0, C: 0, D: 1, E: 2 });
    expect(count).toBe(3);
  });
  it("lists no period unless the tasks are grouped by period", () => {
    const dated = analyse(["0.1", "0.1", "0.2", "0.2", "0.2"]);
    expect(assignSteps(dated.graph, dated.tasks).periods).toEqual([]);
    const plain = analyse();
    expect(assignSteps(plain.graph, plain.tasks, true).periods).toEqual([]);
  });
  it("restarts the count inside each period and ignores a need from another period", () => {
    const { graph, tasks } = analyse(["0.1", "0.1", "0.2", "0.2", "0.2"]);
    const { steps, periods, count } = assignSteps(graph, tasks, true);
    expect(periods).toEqual([
      { period: "0.1", start: 0, end: 2, count: 2 },
      { period: "0.2", start: 2, end: 4, count: 3 },
    ]);
    // C and D need tasks of 0.1 only, so both open 0.2.
    expect(Object.fromEntries(steps)).toEqual({ A: 0, B: 1, C: 2, D: 2, E: 3 });
    expect(count).toBe(4);
  });
  it("orders numeric periods by segment", () => {
    const { graph, tasks } = analyse(["0.10", "0.10", "0.2", "v1", "0.2"]);
    const { periods } = assignSteps(graph, tasks, true);
    expect(periods.map((p) => p.period)).toEqual(["0.2", "0.10", "v1"]);
  });
  it("keeps other period names in the order they first appear", () => {
    const { graph, tasks } = analyse([
      "Spring",
      "Autumn",
      "Spring",
      "Autumn",
      "Winter",
    ]);
    const { periods } = assignSteps(graph, tasks, true);
    expect(periods.map((p) => p.period)).toEqual([
      "Spring",
      "Autumn",
      "Winter",
    ]);
  });
  it("puts the tasks without a period last, as Unscheduled", () => {
    const { graph, tasks } = analyse([undefined, "0.2", "0.1", undefined]);
    const { steps, periods, count } = assignSteps(graph, tasks, true);
    expect(periods).toEqual([
      { period: "0.1", start: 0, end: 1, count: 1 },
      { period: "0.2", start: 1, end: 2, count: 1 },
      { period: "Unscheduled", start: 2, end: 5, count: 3 },
    ]);
    expect(Object.fromEntries(steps)).toEqual({ C: 0, B: 1, A: 2, D: 3, E: 4 });
    expect(count).toBe(5);
  });
});
