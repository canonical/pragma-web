import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const directory = fileURLToPath(
  new URL("../src/spacing-buckets/", import.meta.url),
);

const hostClasses = new Set([
  "bucket-body-reference",
  "bucket-control-field",
  "bucket-gap-example",
  "bucket-grid-body-reference",
  "bucket-peer",
  "bucket-peer-aside",
  "spacing-bucket-rail",
  "spacing-bucket-row",
]);
const failures: string[] = [];

function report(file: string, issue: string) {
  failures.push(`${file}: ${issue}`);
}

function checkCss(file: string, input: string) {
  const css = input
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\$\{[^}]*\}/g, "");
  for (const match of css.matchAll(/(?:^|(?<=[{};]))\s*([^{};]+?)\s*\{/g)) {
    const selector = match[1]?.trim().replace(/\s+/g, " ");
    if (!selector || selector.startsWith("@")) continue;
    const classes = [...selector.matchAll(/\.([a-z][\w-]*)/gi)];
    if (
      /\[\s*class\s*[*~|^$]?=/.test(selector) ||
      classes.length === 0 ||
      classes.some(([, name]) => !name || !hostClasses.has(name))
    ) {
      report(file, `component styling in "${selector}"`);
    }
  }
}

for (const file of readdirSync(directory)) {
  if (!file.endsWith(".tsx") && file !== "comparison.css") continue;
  const source = readFileSync(join(directory, file), "utf8");
  if (
    (file.endsWith(".stories.tsx") || file === "MixedDataTable.tsx") &&
    /\bstyle\s*[:=]|<style\b/.test(source)
  ) {
    report(file, "adds custom CSS to a plain component example");
  }
  if (
    /(?:['"]?--ds-control-(?:group|seat)-[\w-]+['"]?\s*:|setProperty\(\s*['"]--ds-control-(?:group|seat)-)/.test(
      source,
    )
  ) {
    report(file, "sets a control spacing helper property");
  }
  if (/(?<![\w-])spacing-control-(?:group|seat)(?![\w-])/.test(source)) {
    report(file, "adds a control spacing helper class");
  }
  if (file === "comparison.css") {
    checkCss(file, source);
  } else {
    for (const style of source.matchAll(
      /<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/g,
    )) {
      checkCss(file, style[1] ?? "");
    }
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
}
