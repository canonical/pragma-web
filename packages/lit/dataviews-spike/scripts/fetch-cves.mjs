/**
 * Refetches data/cves.json from Ubuntu's public security API, page by page
 * for each priority, so the filter has something to separate. Uses curl:
 * Node's fetch stalled against this host on the machine the spike ran on.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const PAGES = 4;
const PRIORITIES = ["critical", "high", "medium", "low", "negligible"];
const records = new Map();
for (const priority of PRIORITIES) {
  for (let page = 0; page < PAGES; page += 1) {
    const url = `https://ubuntu.com/security/cves.json?priority=${priority}&limit=20&offset=${page * 20}`;
    const { cves } = JSON.parse(
      execFileSync("curl", ["-s", "-m", "60", url], { maxBuffer: 1e8 }),
    );
    for (const cve of cves) {
      records.set(cve.id, {
        id: cve.id,
        package: cve.packages[0]?.name ?? null,
        priority: cve.priority,
        score: cve.cvss3 ?? null,
        published: cve.published?.slice(0, 10) ?? null,
      });
    }
  }
}
writeFileSync(
  new URL("../data/cves.json", import.meta.url),
  `${JSON.stringify([...records.values()], null, 1)}\n`,
);
console.log(records.size);
