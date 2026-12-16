import type { PlanTask } from "./types.js";

// Each instrument subsystem branches into parallel interface and audio work.
// A listening session needs the previous subsystem's output as well as its own.
export function instrument(): PlanTask[] {
  const subsystems = [
    ["Keys", "velocity curve", "aftertouch"],
    ["Pitch", "fine tuning", "pitch bend"],
    ["Oscillator", "wave shape", "phase reset"],
    ["Noise", "noise colour", "noise level"],
    ["Mixer", "input gain", "pan law"],
    ["Filter", "cutoff", "resonance"],
    ["Envelope", "attack time", "release time"],
    ["Delay", "echo time", "feedback"],
    ["Reverb", "room size", "damping"],
    ["Output", "peak meter", "limiter"],
  ];
  return subsystems.flatMap(([band, a, b], i) => {
    const prefix = band.slice(0, 2).toUpperCase();
    const previous = i ? subsystems[i - 1][0].slice(0, 2).toUpperCase() : "";
    const tasks: PlanTask[] = [];
    const add = (
      label: string,
      kind: string,
      needs: number[],
      extra: string[] = [],
    ) => {
      const n = tasks.length + 1;
      const complete = i < 2 ? 10 : i < 5 ? 5 : i < 8 ? 1 : 0;
      tasks.push({
        id: prefix + n,
        label,
        band,
        kind,
        needs: [...needs.map((k) => prefix + k), ...extra],
        duration: kind === "code" ? 3 : 1,
        state:
          n <= complete
            ? "done"
            : n === complete + 1 && i < 8
              ? i === 2
                ? "owner"
                : "doing"
              : "planned",
        description:
          "Listen to " +
          band.toLowerCase() +
          " in isolation and in the full signal chain. Compare a quiet passage with a sustained chord.",
      });
    };
    add("Define " + band.toLowerCase() + " range", "decision", []);
    add("Sketch " + a, "design", [1]);
    add("Model " + a, "experiment", [1]);
    add("Set " + b + " limits", "decision", [1]);
    add("Implement " + a, "code", [2, 3]);
    add("Wire " + b, "code", [4]);
    add("Check live changes", "experiment", [5, 6]);
    add("Save patch settings", "code", [5, 6]);
    add("Compare recordings", "experiment", [7, 8], i ? [previous + "7"] : []);
    add(
      "Approve " + band.toLowerCase() + " sound",
      "pull-request",
      [9],
      i && i % 3 === 0 ? [previous + "10"] : [],
    );
    return tasks;
  });
}

// Twelve components advance independently until each release's joint review.
export function componentReleases(): PlanTask[] {
  const components = [
    "Button",
    "Checkbox",
    "Radio",
    "Switch",
    "Input",
    "Select",
    "Combobox",
    "Slider",
    "Tooltip",
    "Dialog",
    "Drawer",
    "Banner",
  ];
  const tasks: PlanTask[] = [];
  for (const [index, goal] of ["Keyboard", "Contrast", "Scaling"].entries()) {
    const period = "0." + (index + 1);
    const reviews: string[] = [];
    for (const [i, band] of components.entries()) {
      const prefix = String.fromCharCode(65 + i) + (index + 1) + ".";
      const add = (n: number, label: string, kind: string, needs: string[]) => {
        const complete = index === 0 ? 7 : index === 1 ? i % 5 : 0;
        tasks.push({
          id: prefix + n,
          label,
          kind,
          period,
          band,
          needs,
          state:
            n <= complete
              ? "done"
              : index === 1 && n === complete + 1 && i < 5
                ? "doing"
                : "planned",
          description:
            goal +
            " review for " +
            band +
            ". Record the observed behaviour in the component story and link the matching test.",
        });
      };
      add(
        1,
        "Audit " + band.toLowerCase(),
        "experiment",
        index ? ["R" + index] : [],
      );
      add(2, "Agree " + goal.toLowerCase() + " rules", "decision", [
        prefix + 1,
      ]);
      add(3, "Draw edge cases", "design", [prefix + 2]);
      add(4, "Add test fixtures", "infra", [prefix + 1]);
      add(5, "Update " + band.toLowerCase(), "code", [prefix + 3, prefix + 4]);
      add(6, "Verify " + goal.toLowerCase(), "experiment", [prefix + 5]);
      add(7, "Review " + band.toLowerCase() + " changes", "pull-request", [
        prefix + 6,
      ]);
      reviews.push(prefix + 7);
    }
    tasks.push({
      id: "R" + (index + 1),
      band: "Releases",
      period,
      label: "Publish " + goal.toLowerCase() + " updates",
      kind: "decision",
      state: index ? "planned" : "done",
      needs: reviews,
    });
  }
  return tasks;
}
