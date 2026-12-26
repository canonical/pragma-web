/**
 * The reset of the filters' form by a real button, in the built Storybook:
 * only a browser tells of a press before it empties the controls, and lets
 * scripts run between the two.
 */

import { expect, type Page, test } from "playwright/test";
import openStory from "./openStory.js";

const FILTERS = "patterns-dataviews-controls-filters";

/**
 * Give the filters' form a reset button, as an application might, and have
 * the form call a method of the reset's event.
 */
const addResetButton = async (
  page: Page,
  called?: "preventDefault" | "stopPropagation",
): Promise<void> => {
  await page.evaluate((method) => {
    const form = document.querySelector("form.data-views-filters");
    const button = document.createElement("button");
    button.type = "reset";
    button.textContent = "Reset";
    form?.append(button);
    if (method === undefined) return;
    form?.addEventListener("reset", (event) => event[method]());
  }, called);
};

/** What the form's controls show, and how many rows the table does. */
const readDrawn = (page: Page) =>
  page.evaluate(() => ({
    filled: [
      ...document.querySelectorAll<HTMLInputElement>(
        ".data-views-filters input",
      ),
    ]
      .filter((input) =>
        ["checkbox", "radio"].includes(input.type)
          ? input.checked
          : input.value !== "",
      )
      .map((input) => input.value),
    matched: [
      ...document.querySelectorAll<HTMLSelectElement>(
        ".data-views-filters select",
      ),
    ].map((select) => select.value),
    rows: document.querySelectorAll("#storybook-root tbody tr").length,
  }));

for (const by of ["Enter on a button", "a script"]) {
  test(`Default: ${by} resets the filters with their form`, async ({
    page,
  }) => {
    await openStory(page, `${FILTERS}--default`);
    await addResetButton(page);
    const button = page.getByRole("button", { name: "Reset", exact: true });
    const reset = async (): Promise<void> => {
      if (by === "a script") {
        await page.evaluate(() => document.querySelector("form")?.reset());
        return;
      }
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(button).toBeFocused();
    };
    await reset();
    const empty = await readDrawn(page);
    expect(empty.filled).toEqual([]);

    await page.getByRole("textbox", { name: "Host contains" }).fill("a");
    await page.getByRole("spinbutton", { name: "Cores from" }).fill("8");
    await page.getByRole("checkbox", { name: "running" }).check();
    await expect.poll(() => readDrawn(page)).not.toEqual(empty);
    await reset();
    await expect.poll(() => readDrawn(page)).toEqual(empty);
  });

  test(`New operators: ${by} checks Any`, async ({ page }) => {
    await openStory(page, `${FILTERS}--new-operators`);
    await addResetButton(page);
    await page.getByRole("radio", { name: "Has a value" }).check();
    if (by === "a script") {
      await page.evaluate(() => document.querySelector("form")?.reset());
    } else {
      await page.getByRole("button", { name: "Reset", exact: true }).focus();
      await page.keyboard.press("Enter");
    }
    await expect(page.getByRole("radio", { name: "Any" })).toBeChecked();
    // The machines are six, and "Any" submits nothing.
    await expect
      .poll(() => readDrawn(page))
      .toMatchObject({ filled: [""], rows: 6 });
  });
}

test("Default: a reset that goes no further than the form clears the filters", async ({
  page,
}) => {
  await openStory(page, `${FILTERS}--default`);
  await addResetButton(page, "stopPropagation");
  const empty = await readDrawn(page);
  await page.getByRole("checkbox", { name: "running" }).check();
  await expect
    .poll(async () => (await readDrawn(page)).rows)
    .toBeLessThan(empty.rows);
  await page.getByRole("button", { name: "Reset", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => readDrawn(page)).toEqual(empty);
});

test("New operators: a reset the application prevents keeps what applies", async ({
  page,
}) => {
  await openStory(page, `${FILTERS}--new-operators`);
  await addResetButton(page, "preventDefault");
  await page.getByRole("radio", { name: "Has a value" }).check();
  const applied = await readDrawn(page);
  expect(applied.filled).toEqual(["db", ".com", "8 GiB", "true", "ex-gpu"]);

  await page.getByRole("button", { name: "Reset", exact: true }).focus();
  await page.keyboard.press("Enter");

  // What the reset cleared would be gone before a later edit is drawn.
  await page.getByRole("checkbox", { name: "ex-nvme" }).check();
  await expect
    .poll(() => readDrawn(page))
    .toEqual({ ...applied, filled: [...applied.filled, "ex-nvme"] });
});
