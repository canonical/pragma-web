import type { EntityView, EntityWarm } from "./types.js";

/** Every warm a view needs: its own, or each of its sections'. */
export default function readWarms(view: EntityView): readonly EntityWarm[] {
  if ("sections" in view) {
    return view.sections.flatMap(({ warm }) => (warm ? [warm] : []));
  }

  return view.warm ? [view.warm] : [];
}
