import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { createEnhance, ResettingActionForm } from "../index.js";

/** Reads the owner values the fixture prints. */
function readValues(container: HTMLElement): unknown {
  return JSON.parse(
    container.querySelector('[data-testid="values"]')?.textContent ?? "{}",
  );
}

describe("A form reset by enhance after a successful post", () => {
  it("returns every field to its default, and the owner with it", async () => {
    const { enhance, posts } = createEnhance(() => ({
      type: "success",
      status: 200,
    }));
    const page = await render(ResettingActionForm, { enhance });
    await expect
      .poll(() => readValues(page.container))
      .toEqual({ name: "", fruit: ["apple"], volume: 5 });

    await userEvent.type(page.getByLabelText("Name"), "Ada");
    await userEvent.selectOptions(page.getByLabelText("Fruit"), [
      "banana",
      "cherry",
    ]);
    await userEvent.fill(page.getByRole("spinbutton"), "8");
    await expect
      .poll(() => readValues(page.container))
      .toEqual({ name: "Ada", fruit: ["banana", "cherry"], volume: 8 });

    await page.getByRole("button", { name: "Send" }).click();
    await expect.poll(() => posts.length).toBe(1);
    expect(posts.at(0)).toMatchObject({ name: "Ada", volume: "8" });

    await expect
      .poll(() => readValues(page.container))
      .toEqual({ name: "", fruit: ["apple"], volume: 5 });
    await expect.element(page.getByLabelText("Fruit")).toHaveValue(["apple"]);
    await expect.element(page.getByRole("spinbutton")).toHaveValue(5);
  });
});
