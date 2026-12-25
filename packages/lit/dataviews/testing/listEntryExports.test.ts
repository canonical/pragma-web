import * as files from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import listEntryExports from "./listEntryExports.js";

/** An entry of the package, which passes a class and a type on. */
const ENTRY = path.resolve("src/lib/elements/DataViewsTable/index.ts");

const APPROVED = ["default", "type DataViewsTableProps"];

describe("listEntryExports", () => {
  let folder: string;
  beforeAll(() => {
    folder = files.mkdtempSync(path.join(os.tmpdir(), "entry-exports-"));
  });
  afterAll(() => files.rmSync(folder, { recursive: true }));

  it("lists what an entry passes on, and not the tag it types", () => {
    expect(listEntryExports(ENTRY)).toEqual(APPROVED);
  });

  it.each([
    { added: "export const extra = 1;", names: ["extra"] },
    {
      added: "export const { one, two: [three] } = source;",
      names: ["one", "three"],
    },
    { added: "export function extra(): void {}", names: ["extra"] },
    { added: "export class Extra {}", names: ["Extra"] },
    { added: "export enum Extra {}", names: ["Extra"] },
    { added: "export namespace Extra {}", names: ["Extra"] },
    { added: "export type Extra = string;", names: ["type Extra"] },
    { added: "export interface Extra {}", names: ["type Extra"] },
    { added: "export default function extra(): void {}", names: ["default"] },
    { added: "export default 1;", names: ["default"] },
    { added: 'export { extra } from "./extra.js";', names: ["extra"] },
    { added: 'export * from "./extra.js";', names: ["*"] },
    { added: 'export * as extra from "./extra.js";', names: ["*"] },
  ])("lists what the same entry adds by `$added`", ({ added, names }) => {
    const barrel = path.join(folder, "index.ts");
    files.writeFileSync(barrel, `${files.readFileSync(ENTRY, "utf8")}${added}`);

    expect(listEntryExports(barrel)).toEqual([...APPROVED, ...names].sort());
  });
});
