import type { PlanTask } from "./types.js";

/** One step of a ladder. Its id is local to its file. */
export interface LadderStep {
  id: string;
  label: string;
  kind?: string;
  /** A step of this ladder (`B1`), a step of another (`spec:S7`), or a whole linked ladder (`api`). */
  needs?: readonly string[];
  period?: string;
  release?: string;
  owner?: string;
  state?: string;
  description?: string;
  /**
   * For kind `ladder`: the linked ladder this step stands for.
   * Join a linked ladder at one entry and leave it at one exit where you can.
   * Several points are allowed and drawn, and are not recommended.
   */
  ladder?: string;
}

/** The steps of one plan, as facts. Pages and charts are views of it. */
export interface Ladder {
  ladder: string;
  title: string;
  owner?: string;
  /** The page drawn from this ladder. A linked ladder's node opens it. */
  page?: string;
  steps?: readonly LadderStep[];
  bands?: readonly { name: string; steps: readonly LadderStep[] }[];
}

/** Which ladders are drawn step by step, and which stand as one node each. */
export interface PlanManifest {
  title?: string;
  compose: readonly Ladder[];
  link?: Readonly<Record<string, Ladder>>;
}

const steps = (ladder: Ladder) => [
  ...(ladder.steps ?? []).map((step) => ({ step, band: ladder.title })),
  ...(ladder.bands ?? []).flatMap((band) =>
    band.steps.map((step) => ({ step, band: band.name })),
  ),
];
const done = (state?: string) =>
  /^(done|met|merged|closed|ruled)\b/i.test(state ?? "");

/** Every ladder a manifest knows, composed or linked, by name. */
export function laddersOf(manifest: PlanManifest) {
  return new Map<string, Ladder>([
    ...manifest.compose.map((ladder) => [ladder.ladder, ladder] as const),
    ...Object.entries(manifest.link ?? {}),
  ]);
}

/**
 * Step through a linked ladder's node into its own graph. Inside, that ladder
 * is drawn step by step and every other ladder becomes a doorway in turn.
 */
export function enter(manifest: PlanManifest, name: string): PlanManifest {
  const ladders = laddersOf(manifest);
  const ladder = ladders.get(name);
  if (!ladder) return manifest;
  ladders.delete(name);
  return {
    title: ladder.title,
    compose: [ladder],
    link: Object.fromEntries(ladders),
  };
}

/**
 * Expand linked ladders in place: each is drawn step by step with the rest.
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
 * Draw every step of the composed ladders in one graph, and each linked ladder
 * as one node: a doorway to a whole other graph. With `referenced`, a linked
 * ladder that no step names is left out.
 */
export function composePlan(
  manifest: PlanManifest,
  referenced = false,
): PlanTask[] {
  const link = manifest.link ?? {};
  const tasks: PlanTask[] = [];
  const stated = new Set<string>();
  // A linked ladder shows its own progress and owner, read from its file.
  const node = (name: string, step?: LadderStep, needs: string[] = []) => {
    const ladder = link[name];
    const all = ladder ? steps(ladder) : [];
    const complete = all.filter(({ step: s }) => done(s.state)).length;
    stated.add(name);
    tasks.push({
      id: name,
      kind: "ladder",
      label: step?.label ?? ladder?.title ?? name,
      band: "Linked ladders",
      needs,
      period: step?.period ?? step?.release,
      href: ladder?.page,
      summary: ladder ? `${complete} of ${all.length}` : undefined,
      state: (!ladder
        ? step?.state
        : complete === all.length && all.length
          ? "done"
          : complete ||
              all.some(({ step: s }) =>
                /^(doing|under way)/i.test(s.state ?? ""),
              )
            ? "doing"
            : "planned") as PlanTask["state"],
      description: ladder
        ? `${complete} of ${all.length} done${ladder.owner ? " · kept by " + ladder.owner : ""}`
        : step?.description,
    });
  };
  const composed = new Map(
    manifest.compose.map((ladder) => [ladder.ladder, ladder]),
  );
  const entries = new Map<string, string[]>();
  for (const ladder of manifest.compose) {
    // Inside a file an id is local. Across files it is written ladder:id.
    // A step of kind ladder is the linked ladder's own node, under its name.
    const local = new Map(
      steps(ladder).map(({ step }) => [
        step.id,
        step.kind === "ladder"
          ? (step.ladder ?? step.id)
          : ladder.ladder + ":" + step.id,
      ]),
    );
    const reference = (id: string) => local.get(id) ?? id;
    for (const { step, band } of steps(ladder)) {
      const needs = (step.needs ?? []).map(reference);
      if (step.kind === "ladder") {
        const target = step.ladder ?? step.id;
        // An expanded ladder has no node. What its node needed, its first steps need.
        if (composed.has(target)) entries.set(target, needs);
        else node(target, step, needs);
        continue;
      }
      tasks.push({
        id: ladder.ladder + ":" + step.id,
        label: step.label,
        kind: step.kind,
        band,
        needs,
        period: step.period ?? step.release,
        state: step.state as PlanTask["state"],
        description:
          [step.description, step.owner && "Kept by " + step.owner]
            .filter(Boolean)
            .join(" · ") || undefined,
      });
    }
  }
  // A need on a whole ladder that is drawn step by step waits on its last steps.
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
    if (!stated.has(name) && (!referenced || named(name))) node(name);
  return tasks;
}
