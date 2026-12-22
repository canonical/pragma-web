import readMachines from "../../../src/trial/readMachines.js";

/**
 * One page for an address, and the last one for a page past it. The query it
 * answers stays the one asked.
 */
export default function readLastPage(
  params: string,
): ReturnType<typeof readMachines> {
  const asked = readMachines(params);
  const { matched } = asked.page.counts;
  const { page, size } = asked.query.window;
  if (matched.kind !== "exact" || page <= 1) return asked;
  const last = Math.max(1, Math.ceil(matched.value / size));
  if (page <= last) return asked;
  const corrected = new URLSearchParams(params);
  corrected.set("page", String(last));
  return { query: asked.query, page: readMachines(`${corrected}`).page };
}
