import type {
  TimelineItem,
  TimelineMarkerCombination,
  TimelineMarkerSize,
} from "../types.js";

/** Find the index where each run of equal, defined values starts. */
function findRunStarts(values: readonly (string | undefined)[]): Set<number> {
  const firsts = new Set<number>();
  let previous: string | undefined;
  values.forEach((value, index) => {
    if (value === undefined) {
      previous = undefined;
    } else if (value !== previous) {
      firsts.add(index);
      previous = value;
    }
  });
  return firsts;
}

/** Marker sizes from the combination rules alone, before per-item overrides. */
function deriveMarkerSizes(
  items: readonly TimelineItem[],
  combination: TimelineMarkerCombination,
): TimelineMarkerSize[] {
  if (
    combination === "large" ||
    combination === "medium" ||
    combination === "small"
  ) {
    return items.map(() => combination);
  }

  const actorRunStarts = findRunStarts(items.map((item) => item.actorId));

  if (combination === "large-medium" || combination === "large-small") {
    const rest = combination === "large-medium" ? "medium" : "small";
    return items.map((_, index) =>
      actorRunStarts.has(index) ? "large" : rest,
    );
  }

  if (combination === "medium-small") {
    return items.map((_, index) =>
      actorRunStarts.has(index) ? "medium" : "small",
    );
  }

  // All sizes: large for the first event of each actor run, then type runs
  // counted afresh within each run's remaining events — medium for the first
  // event of each type sequence there, small for the rest.
  let currentActor: string | undefined;
  let inActorRun = false;
  let currentType: string | undefined;
  return items.map((item) => {
    if (
      item.actorId !== undefined &&
      (!inActorRun || item.actorId !== currentActor)
    ) {
      inActorRun = true;
      currentActor = item.actorId;
      currentType = undefined;
      return "large";
    }
    if (item.actorId === undefined) {
      inActorRun = false;
      currentActor = undefined;
    }
    if (item.eventType === undefined) {
      currentType = undefined;
      return "small";
    }
    if (item.eventType !== currentType) {
      currentType = item.eventType;
      return "medium";
    }
    return "small";
  });
}

/**
 * Resolve each item's marker size from the combination rules. An explicit
 * `marker.size` on the item wins over the derived size.
 */
export default function resolveMarkerSizes(
  items: readonly TimelineItem[],
  combination: TimelineMarkerCombination,
): TimelineMarkerSize[] {
  return deriveMarkerSizes(items, combination).map(
    (size, index) => items.at(index)?.marker?.size ?? size,
  );
}
