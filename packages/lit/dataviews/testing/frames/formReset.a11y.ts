/**
 * The reset of a form a part draws, by a real button and by a script: only a
 * browser tells of a press before it empties the controls, and lets scripts
 * run between the two.
 */

import { expect, type Locator, type Page, test } from "playwright/test";
import openStory from "./openStory.js";

const FILTERS = "patterns-dataviews-controls-filters";

const QUICK =
  "patterns-dataviews-controls-querybar-quick-filters--quick-filters";

const RESETS = ["Enter on a button", "a script"] as const;

/** Give a form a reset button, as an application's script might. */
const addResetButton = async (form: Locator): Promise<Locator> => {
  await form.evaluate((element) => {
    const button = document.createElement("button");
    button.type = "reset";
    button.textContent = "Reset";
    element.append(button);
  });
  return form.getByRole("button", { name: "Reset", exact: true });
};

/** Reset a form from its button, which keeps the focus. */
const reset = async (
  form: Locator,
  button: Locator,
  by: (typeof RESETS)[number],
): Promise<void> => {
  await button.focus();
  if (by === "a script") {
    await form.evaluate((element) => (element as HTMLFormElement).reset());
  } else {
    await button.press("Enter");
  }
  // What follows a reset waits for a task: a later one runs after it.
  await form.evaluate(() => new Promise((done) => setTimeout(done)));
  await expect(button).toBeFocused();
};

/** What a form's controls show: each value, and each box that is ticked. */
const readControls = (form: Locator): Promise<readonly string[]> =>
  form.evaluate((element) =>
    [...(element as HTMLFormElement).elements].flatMap((control) => {
      if (control instanceof HTMLSelectElement) return [control.value];
      if (!(control instanceof HTMLInputElement)) return [];
      return ["checkbox", "radio"].includes(control.type)
        ? control.checked
          ? [`${control.value} checked`]
          : []
        : [control.value];
    }),
  );

const countRows = (page: Page): Promise<number> =>
  page.locator("ds-data-views-table tbody tr").count();

for (const by of RESETS) {
  test(`${by} clears what applies, and what is half typed`, async ({
    page,
  }) => {
    await openStory(page, `${FILTERS}--default`);
    const form = page.locator("ds-data-views-filters form");
    const button = await addResetButton(form);
    const drawn = await readControls(form);
    const rows = await countRows(page);

    await page.getByRole("textbox", { name: "Host contains" }).fill("a");
    await page.getByRole("spinbutton", { name: "Cores from" }).fill("8");
    // Half a number: the field reads as empty, and is not.
    await page.getByRole("spinbutton", { name: "Cores to" }).focus();
    await page.keyboard.type("1e");
    await page.getByRole("checkbox", { name: "running" }).check();
    await expect.poll(() => countRows(page)).toBeLessThan(rows);

    await reset(form, button, by);

    expect(await readControls(form)).toEqual(drawn);
    await expect.poll(() => countRows(page)).toBe(rows);
    expect(
      await page
        .getByRole("spinbutton", { name: "Cores to" })
        .evaluate((input) => (input as HTMLInputElement).validity.badInput),
    ).toBe(false);
  });

  test(`${by} checks Any, and gives a way of matching that came with its filter back`, async ({
    page,
  }) => {
    await openStory(page, `${FILTERS}--new-operators`);
    const form = page.locator("ds-data-views-filters form");
    const button = await addResetButton(form);
    await page.getByRole("radio", { name: "Has a value" }).check();

    await reset(form, button, by);

    await expect(page.getByRole("radio", { name: "Any" })).toBeChecked();
    await expect(
      page.getByRole("combobox", { name: "How Host matches" }),
    ).toHaveValue("contains");
    expect((await readControls(form)).filter((shown) => shown !== "")).toEqual([
      "contains",
      " checked",
    ]);
    await expect.poll(() => countRows(page)).toBe(6);
  });

  test(`${by} clears the quick filter of its panel, and no other`, async ({
    page,
  }) => {
    await openStory(page, QUICK);
    const openPanel = async (name: string): Promise<Locator> => {
      const trigger = page.getByRole("button", { name, exact: true });
      await trigger.focus();
      await page.keyboard.press("Enter");
      // Its name says what applies: the panel is found by its field instead.
      const id = await trigger.getAttribute("aria-controls");
      return page.locator(`#${id} form`);
    };
    const pool = await openPanel("pool");
    await pool.getByRole("searchbox").fill("pool-03");
    await pool.getByRole("checkbox").check();
    await expect.poll(() => countRows(page)).toBe(5);

    const memory = await openPanel("memory");
    const drawn = await readControls(memory);
    await memory.getByRole("textbox").first().fill("8 GiB");
    await memory.getByRole("textbox").last().fill("much");
    const button = await addResetButton(memory);
    await reset(memory, button, by);
    expect(await readControls(memory)).toEqual(drawn);
    await expect(memory.locator(".error")).toHaveCount(0);
    await expect.poll(() => countRows(page)).toBe(5);

    const again = await openPanel("pool, 1 applied");
    await reset(again, await addResetButton(again), by);
    expect((await readControls(again)).filter((shown) => shown !== "")).toEqual(
      [],
    );
    await expect(again.getByRole("checkbox")).toHaveCount(12);
    await expect.poll(() => countRows(page)).toBe(50);
  });
}

test("a reset the application prevents changes nothing", async ({ page }) => {
  await openStory(page, `${FILTERS}--new-operators`);
  const form = page.locator("ds-data-views-filters form");
  const button = await addResetButton(form);
  await form.evaluate((element) =>
    element.addEventListener("reset", (event) => event.preventDefault()),
  );
  const drawn = await readControls(form);

  await reset(form, button, "Enter on a button");

  expect(await readControls(form)).toEqual(drawn);
  expect(await countRows(page)).toBe(1);
});
