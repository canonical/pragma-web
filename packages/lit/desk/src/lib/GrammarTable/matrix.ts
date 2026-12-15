import type { GrammarEntity, GrammarVerb } from "./types.js";

export function forceOf(verb: GrammarVerb) {
  return verb.force || verb.register || "Unspecified";
}

export function identifies(entity: GrammarEntity, target: string) {
  return entity.id === target || entity.name === target;
}

/** Narrow both axes to applicable pairs. Preserve untargeted movement verbs. */
export function matrix(
  entities: readonly GrammarEntity[],
  verbs: readonly GrammarVerb[],
  query: string,
  force: string,
) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const columns = entities.map((entity) => ({
    entity,
    text: [entity.id, entity.name, entity.glyph, entity.home, entity.vital]
      .join(" ")
      .toLowerCase(),
  }));
  const visible = new Set<GrammarEntity>();
  const rows = [];
  for (const verb of verbs) {
    if (force && forceOf(verb) !== force) continue;
    const text = [
      verb.id,
      verb.name,
      verb.key,
      verb.force,
      verb.register,
      verb.gesture,
      verb.home,
    ]
      .join(" ")
      .toLowerCase();
    const remaining = terms.filter((term) => !text.includes(term));
    const targets = new Set<GrammarEntity>();
    let assigned = false;
    for (const { entity, text } of columns) {
      if (!verb.on.some((target) => identifies(entity, target))) continue;
      assigned = true;
      if (!remaining.every((term) => text.includes(term))) continue;
      targets.add(entity);
      visible.add(entity);
    }
    if (targets.size || (!assigned && !remaining.length))
      rows.push({ verb, targets });
  }
  return {
    rows,
    columns:
      terms.length || force
        ? entities.filter((entity) => visible.has(entity))
        : entities,
  };
}
