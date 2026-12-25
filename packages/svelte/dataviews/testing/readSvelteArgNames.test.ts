import { describe, expect, it } from "vitest";
import readSvelteArgNames from "./readSvelteArgNames.js";

/** A story file whose stories start with one arg, their meta's. */
const spellFile = (stories: string): string =>
  `<script lang="ts" module>
    const { Story } = defineMeta({ args: { label: "Machines" } });
  </script>
  ${stories}`;

describe("readSvelteArgNames", () => {
  it("joins the meta's names and each story's own", () => {
    const source = spellFile(
      `<Story name="Default" />
       <Story name="Five to a page" exportName="Sized" args={{ sizes: [5] }} />`,
    );
    expect(readSvelteArgNames(source, ["Default", "Sized"])).toEqual({
      Default: ["label"],
      Sized: ["label", "sizes"],
    });
  });

  it.each([
    ["args spread from another's", "args={{ ...shared }}"],
    ["args held elsewhere", "args={shared}"],
    ["a story spread from another", "{...shared}"],
  ])("refuses %s, whose names it cannot see", (_what, args) => {
    const source = spellFile(`<Story name="Odd" ${args} />`);
    expect(() => readSvelteArgNames(source, ["Odd"])).toThrow(
      /the story "Odd"/,
    );
  });

  it("refuses an export no story writes", () => {
    expect(() => readSvelteArgNames(spellFile(""), ["Gone"])).toThrow(
      /the story "Gone"/,
    );
  });
});
