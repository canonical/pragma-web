import type { Activity } from "./activities.types.js";

/** One activity of the given identity, actor and kind, on the given day of June 2024. */
export default function activity(
  id: string,
  day: number,
  actor = "jane",
  kind: Activity["kind"] = "comment",
): Activity {
  return {
    id,
    at: `2024-06-${String(day).padStart(2, "0")}T09:00:00Z`,
    actor,
    actorName: actor === "jane" ? "Jane Doe" : "John Roe",
    kind,
    summary: `${kind} ${id}`,
  };
}
