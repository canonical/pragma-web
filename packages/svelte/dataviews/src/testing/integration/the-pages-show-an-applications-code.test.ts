// @vitest-environment jsdom
import type { StoryContext } from "@storybook/svelte-vite";
import { beforeAll, describe, expect, it } from "vitest";
import preview from "../../../.storybook/preview.js";

type Story = Pick<StoryContext, "parameters">;

/** A source a page lets its reader open. */
type Shown = { readonly canvas: string; readonly story: Story | undefined };

const pages = import.meta.glob<string>("../../**/*.mdx", {
  query: "?raw",
  import: "default",
  eager: true,
});
const modules = import.meta.glob<Readonly<Record<string, Story>>>(
  "../../**/*.stories.svelte",
);

/** Where a path of either listing stands, whichever way it is spelled. */
const locate = (path: string, from = ""): string =>
  new URL(path, new URL(from, "file:///package/src/testing/integration/")).href;

/** Load the story of every canvas that does not hide its source. */
const loadShown = (): Promise<readonly Shown[]> =>
  Promise.all(
    Object.entries(pages).flatMap(([page, text]) =>
      [...text.matchAll(/<Canvas of=\{(\w+)\.(\w+)\}(.*)\/>/g)]
        .filter(([, , , props = ""]) => !props.includes('sourceState="none"'))
        .map(async ([canvas, namespace, name = ""]) => {
          const [, file = ""] =
            text.match(new RegExp(`\\* as ${namespace} from "(.+)"`)) ?? [];
          const load = Object.entries(modules).find(
            ([path]) => locate(path) === locate(file, page),
          )?.[1];
          return {
            canvas: `${page}: ${canvas}`,
            story: (await load?.())?.[name],
          };
        }),
    ),
  );

describe("the pages show an application's code", () => {
  let shown: readonly Shown[] = [];
  beforeAll(async () => {
    shown = await loadShown();
  }, 120_000);

  it("spells each source a reader may open with the package's public names", () => {
    const show = preview.parameters?.docs?.source?.transform;

    // Pages that let nothing be opened would show nothing wrong.
    expect(shown).not.toEqual([]);
    for (const { canvas, story } of shown) {
      const code = show?.("the story's own code", story);
      expect(code, canvas).toContain('from "@canonical/dataviews-svelte";');
      expect(code, canvas).not.toContain('"../');
    }
  });
});
