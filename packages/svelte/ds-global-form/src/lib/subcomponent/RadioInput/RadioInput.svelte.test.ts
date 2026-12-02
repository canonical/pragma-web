import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import Bound from "../../../testing/Bound.fixtures.svelte";
import ChoiceGroup from "../../../testing/ChoiceGroup.fixtures.svelte";
import readBound from "../../../testing/readBound.js";
import createFormState from "../../utils/owner/createFormState.svelte.js";
import { RadioInput } from "./index.js";

/** Returns the radio labelled `name`. */
const readRadio = (container: HTMLElement, name: string) =>
  container.querySelector(`[aria-label="${name}"]`) as HTMLInputElement;

describe("RadioInput", () => {
  it("reports its selection through checked", async () => {
    const page = await render(Bound, {
      of: RadioInput,
      binding: "checked",
      name: "plan",
    });
    (page.container.querySelector("input") as HTMLInputElement).click();
    await expect.poll(() => readBound(page.container)).toBe(true);
  });

  it("sets a bound group to its value, and follows it", async () => {
    const page = await render(ChoiceGroup, {
      kind: "radio",
      choices: ["free", "pro", undefined],
      picked: "",
    });
    expect(readRadio(page.container, "free").checked).toBe(false);
    readRadio(page.container, "pro").click();
    await expect.poll(() => readBound(page.container)).toBe("pro");
    readRadio(page.container, "default").click();
    await expect.poll(() => readBound(page.container)).toBe("on");
    await page.rerender({ picked: "free" });
    expect(readRadio(page.container, "free").checked).toBe(true);
    expect(readRadio(page.container, "default").checked).toBe(false);
  });

  it("writes its group through an owner", async () => {
    const owner = createFormState<Record<string, unknown>>({
      defaultValues: { plan: "free" },
    });
    const page = await render(ChoiceGroup, {
      kind: "radio",
      choices: ["free", "pro"],
      name: "plan",
      owner,
    });
    expect(readRadio(page.container, "free").checked).toBe(true);
    readRadio(page.container, "pro").click();
    expect(owner.values.plan).toBe("pro");
    flushSync();
    owner.setValue("plan", "free");
    flushSync();
    expect(readRadio(page.container, "free").checked).toBe(true);
  });

  it("is checked again when its group changes away and back in one flush", async () => {
    const owner = createFormState<Record<string, unknown>>({
      defaultValues: { plan: "free" },
    });
    const page = await render(ChoiceGroup, {
      kind: "radio",
      choices: ["free", "pro"],
      name: "plan",
      owner,
    });
    flushSync();
    readRadio(page.container, "pro").click();
    owner.setValue("plan", "free");
    flushSync();
    expect(readRadio(page.container, "free").checked).toBe(true);
    expect(readRadio(page.container, "pro").checked).toBe(false);
  });
});
