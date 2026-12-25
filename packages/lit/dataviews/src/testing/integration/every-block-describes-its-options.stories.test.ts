/// <reference types="vite/types/importMeta.d.ts" />
import { describe, expect, it } from "vitest";

/** What this test reads of a block's story file. */
type BlockStories = {
  readonly default: {
    readonly argTypes?: Readonly<
      Record<string, { readonly description?: string }>
    >;
    readonly parameters?: {
      readonly docs?: {
        readonly description?: { readonly component?: string };
      };
    };
  };
};

const BLOCKS = import.meta.glob<BlockStories>(
  "../../lib/elements/DataViewsQueryBar/common/*.stories.ts",
);

// A block is a function, so its docs page says only what its stories state.
// The compiler holds the names to the options the function takes.
describe("every block describes itself and each option it takes", () => {
  it("finds the blocks", () => {
    expect(Object.keys(BLOCKS)).not.toHaveLength(0);
  });

  it.each(
    Object.entries(BLOCKS).map(([file, load]) => ({
      name: file.replace(/^.*\/|\.stories\.ts$/g, ""),
      load,
    })),
  )("$name", async ({ load }) => {
    const { argTypes = {}, parameters } = (await load()).default;
    expect(parameters?.docs?.description?.component).toBeTruthy();
    expect(Object.keys(argTypes)).not.toHaveLength(0);
    expect(
      Object.entries(argTypes)
        .filter(([, { description }]) => !description)
        .map(([name]) => name),
    ).toEqual([]);
  });
});
