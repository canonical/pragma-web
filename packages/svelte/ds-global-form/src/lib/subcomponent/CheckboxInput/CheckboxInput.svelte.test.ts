import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import Bound from "../../../testing/Bound.fixtures.svelte";
import ChoiceGroup from "../../../testing/ChoiceGroup.fixtures.svelte";
import readBound from "../../../testing/readBound.js";
import createFormState from "../../utils/owner/createFormState.svelte.js";
import { CheckboxInput } from "./index.js";

/** Returns the checkbox labelled `name`. */
const readBox = (container: HTMLElement, name: string) =>
  container.querySelector(`[aria-label="${name}"]`) as HTMLInputElement;

describe("CheckboxInput", () => {
  it("binds its checked state", async () => {
    const page = await render(Bound, {
      of: CheckboxInput,
      binding: "checked",
      name: "agree",
    });
    (page.container.querySelector("input") as HTMLInputElement).click();
    await expect.poll(() => readBound(page.container)).toBe(true);
  });

  it("adds and removes its value in a bound group", async () => {
    const page = await render(ChoiceGroup, {
      kind: "checkbox",
      choices: ["a", "b", undefined],
      selected: ["b"],
    });
    expect(readBox(page.container, "a").checked).toBe(false);
    expect(readBox(page.container, "b").checked).toBe(true);
    readBox(page.container, "a").click();
    readBox(page.container, "b").click();
    readBox(page.container, "default").click();
    await expect.poll(() => readBound(page.container)).toEqual(["a", "on"]);
  });

  it("follows a group written elsewhere", async () => {
    const page = await render(ChoiceGroup, {
      kind: "checkbox",
      choices: ["a", "b"],
      selected: [],
    });
    await page.rerender({ selected: ["b"] });
    expect(readBox(page.container, "b").checked).toBe(true);
  });

  it("writes its group through an owner", async () => {
    const owner = createFormState<Record<string, unknown>>({
      defaultValues: { toppings: ["ham"] },
    });
    const page = await render(ChoiceGroup, {
      kind: "checkbox",
      choices: ["cheese", "ham"],
      name: "toppings",
      owner,
    });
    expect(readBox(page.container, "ham").checked).toBe(true);
    readBox(page.container, "cheese").click();
    expect(owner.values.toppings).toEqual(["ham", "cheese"]);
    owner.setValue("toppings", []);
    flushSync();
    expect(readBox(page.container, "ham").checked).toBe(false);
  });
});
