import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import ChoiceGroup from "../../../testing/ChoiceGroup.fixtures.svelte";
import readBound from "../../../testing/readBound.js";

describe("CheckboxField", () => {
  it("posts its controlValue and adds it to a bound group", async () => {
    const page = await render(ChoiceGroup, {
      kind: "field",
      choices: ["cheese", "ham"],
      name: "toppings",
      selected: [],
    });
    const cheese = page.getByRole("checkbox", { name: /^cheese/ });
    expect((cheese.element() as HTMLInputElement).value).toBe("cheese");
    (cheese.element() as HTMLElement).click();
    await expect.poll(() => readBound(page.container)).toEqual(["cheese"]);
  });

  it("removes its value from the group when it hides", async () => {
    const page = await render(ChoiceGroup, {
      kind: "field",
      choices: ["cheese", undefined],
      selected: ["cheese", "on"],
    });
    await page.rerender({ hidden: ["cheese", "default"] });
    await expect.poll(() => readBound(page.container)).toEqual([]);
  });

  it("leaves an unbound group alone when it hides", async () => {
    const page = await render(ChoiceGroup, {
      kind: "field",
      choices: ["cheese"],
    });
    await page.rerender({ hidden: ["cheese"] });
    expect(readBound(page.container)).toBeNull();
  });
});
