/**
 * Writes src/demo/blocks.json from two real datasets in this repository: the
 * blocks of the design-system graph (@canonical/design-system, pinned at the
 * root) and the implementations collected under data/.
 */
import { globSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../../../..");
const graph = resolve(root, "node_modules/@canonical/design-system/data");

const libraries = new Map<string, string[]>();
for (const file of globSync(`${root}/data/*/implementationObjects.ttl`)) {
  const library = file.split("/").at(-2) as string;
  for (const [, block] of readFileSync(file, "utf8").matchAll(
    /ds:implementsBlock ds:(\S+?)[;.]\s*$/gm,
  )) {
    const held = libraries.get(block as string) ?? [];
    libraries.set(block as string, [...held, library]);
  }
}

const blocks = [];
for (const file of globSync(`${graph}/**/*.ttl`).sort()) {
  const text = readFileSync(file, "utf8");
  const head = text.match(
    /^ds:(\S+) a ds:(Component|Pattern|Subcomponent|Layout|Group)\b/m,
  );
  if (head === null) continue;
  const [, id, kind] = head as unknown as [string, string, string];
  const read = (name: string): string | null => {
    const found = text.match(
      new RegExp(`ds:${name} ("(?:[^"\\\\]|\\\\.)*")`),
    )?.[1];
    return found === undefined ? null : (JSON.parse(found) as string);
  };
  const implementedIn = libraries.get(id) ?? [];
  blocks.push({
    id,
    name: read("name") ?? id,
    kind: kind.toLowerCase(),
    tier: id.split(".")[0],
    summary: read("summary"),
    implementations: implementedIn.length,
    libraries: implementedIn,
  });
}
writeFileSync(
  resolve(import.meta.dirname, "../src/demo/blocks.json"),
  `${JSON.stringify(blocks, null, 1)}\n`,
);
console.log(`${blocks.length} blocks`);
