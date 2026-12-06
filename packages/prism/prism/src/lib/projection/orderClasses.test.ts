import { describe, expect, it } from "vitest";
import orderClasses from "./orderClasses.js";

const named = (curie: string, superclasses: readonly unknown[] = []) => ({
  uri: `https://ds.canonical.com/${curie.split(":")[1]}`,
  _meta: { curie },
  superclasses,
});

describe("orderClasses", () => {
  it("puts every class before its superclasses, whatever order the graph lists them in", () => {
    const root = named("ds:Thing");
    const block = named("ds:UIBlock", [root]);
    const component = named("ds:Component", [block, root]);

    expect(
      orderClasses({ ...component, superclasses: [root, block] }).map(
        ({ curie }) => curie,
      ),
    ).toEqual(["ds:Component", "ds:UIBlock", "ds:Thing"]);
  });

  it("keeps the graph's order between ancestors on separate branches", () => {
    const left = named("ds:Left");
    const right = named("ds:Right");

    expect(
      orderClasses({ ...named("ds:Both"), superclasses: [right, left] }).map(
        ({ curie }) => curie,
      ),
    ).toEqual(["ds:Both", "ds:Right", "ds:Left"]);
  });
});
