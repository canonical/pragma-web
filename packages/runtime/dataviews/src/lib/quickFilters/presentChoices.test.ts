import { describe, expect, it } from "vitest";
import createFilterScene from "../../../testing/createFilterScene.js";
import type { Facet } from "../result/index.js";
import presentChoices from "./presentChoices.js";

describe("presentChoices", () => {
  const status = {
    field: "status",
    kind: "choices",
    options: ["failed", "ready"],
  } as const;

  it("ticks what its set holds, and counts what was counted", () => {
    const facet: Facet = {
      kind: "values",
      values: [{ value: "failed", count: { kind: "exact", value: 4 } }],
    };
    const scene = createFilterScene(status, "status=failed");
    const { words } = presentChoices({
      ...scene,
      facet: { latest: facet, answered: facet, isAwaited: false },
    });
    expect(words.options).toMatchObject([
      { label: "failed", checked: true, count: "4" },
      { label: "ready", checked: false, count: "0" },
    ]);
  });

  it("offers the switch once scripts run and a set stands", () => {
    const scene = createFilterScene(status, "status=failed");
    expect(presentChoices(scene).words.switch).toBeNull();
    const { words, controls } = presentChoices({ ...scene, isScripted: true });
    expect(words.switch?.id).toBe("status:switch");
    expect(controls.at(-1)?.id).toBe("status:switch");
  });

  it("offers none-of where any-of is not", () => {
    const scene = createFilterScene(status);
    const { words } = presentChoices({ ...scene, offered: ["isNone"] });
    expect(words.legend).toBe("status is none of");
    expect(words.options.at(0)).toMatchObject({ disabled: false });
  });
});
