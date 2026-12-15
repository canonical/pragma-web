import { matcher } from "./match.js";
import type { DeskItem } from "./types.js";

export const identity = (item: DeskItem) => item.url ?? item.key;
export const title = (item: DeskItem) => item.label ?? identity(item);
export const drills = (item: DeskItem, depth: number) =>
  Boolean(
    item.items?.length &&
      (item.mode ? item.mode === "drill" : depth === 0 && item.url),
  );

export type Entry = { item: DeskItem; parents: DeskItem[] };
export function entries(items: DeskItem[], parents: DeskItem[] = []): Entry[] {
  return items.flatMap((item) => {
    if (item.disabled || item.presentational || parents.includes(item))
      return [];
    return [
      { item, parents },
      ...entries(item.items ?? [], [...parents, item]),
    ];
  });
}

export function linkURL(url: string, base: string) {
  try {
    const target = new URL(url, base);
    if (
      ["https:", "http:", "file:", "mailto:", "tel:"].includes(target.protocol)
    )
      return target.href;
  } catch {}
  return undefined;
}

/** Prefer a direct fragment, then its owning page. Query strings may identify distinct views. */
export function activeEntry(list: Entry[], current: string, base: string) {
  const here = linkURL(current, base);
  if (!here) return;
  const page = here.split("#")[0];
  const candidates = list.filter(({ item }) => item.url !== undefined);
  const urls = candidates.map(({ item }) => linkURL(item.url ?? "", base));
  for (const address of [here, page, page.split("?")[0]]) {
    const matches = candidates.filter((_, i) => urls[i] === address);
    if (matches.length)
      return matches.find((e) => e.parents.some(drills)) ?? matches[0];
  }
}

export function search(list: Entry[], query: string, active?: Entry) {
  const score = matcher(query);
  const scope = active?.parents[0] ?? active?.item;
  return list
    .flatMap((entry) => {
      const { item, parents } = entry;
      if (item.url === undefined) return [];
      const rank = score(
        title(item),
        item.key ?? "",
        parents.flatMap((parent) => [title(parent), parent.key ?? ""]),
      );
      if (!Number.isFinite(rank)) return [];
      return [{ entry, rank, local: (parents[0] ?? item) === scope }];
    })
    .sort((a, b) => a.rank - b.rank || Number(b.local) - Number(a.local))
    .map((match) => match.entry);
}
