/**
 * A reset the application prevents, over the panel of a quick filter in the
 * built Storybook: only a real press lets scripts run before the application
 * hears of the reset, and may prevent it.
 */

import { expect, type Page, test } from "playwright/test";
import openStory from "./openStory.js";

/** One edit in the panel of a quick filter. */
type Example = {
  /** What is edited, as the title of the test says it. */
  readonly what: string;
  /** The button that opens the panel. */
  readonly button: string;
  readonly edit: (page: Page) => Promise<void>;
  /** What the address says once the edit applies. */
  readonly applied: Readonly<Record<string, string>>;
};

const EXAMPLES: readonly Example[] = [
  {
    what: "a ticked option",
    button: "pool",
    edit: (page) => page.getByRole("checkbox", { name: "ex-pool-01" }).check(),
    applied: { pool: "ex-pool-01" },
  },
  {
    what: "the search of the options",
    button: "pool",
    edit: (page) => page.getByRole("searchbox").fill("03"),
    applied: {},
  },
  {
    what: "a typed value",
    button: "memory",
    edit: async (page) => {
      const input = page.locator('[data-control="memory:gte"]');
      await input.fill("8192");
      await input.press("Enter");
    },
    applied: { memory__gte: "8192" },
  },
];

/** What the open panel's controls hold. */
const readPanel = (page: Page) =>
  page
    .locator("[popover]:popover-open input")
    .evaluateAll((inputs) =>
      inputs.map((input) => [
        (input as HTMLInputElement).value,
        (input as HTMLInputElement).checked,
      ]),
    );

/** What the address says of the fields these tests edit. */
const readApplied = (page: Page) => {
  const { searchParams } = new URL(page.url());
  return Object.fromEntries(
    ["pool", "memory__gte", "status"].flatMap((name) => {
      const value = searchParams.get(name);
      return value === null ? [] : [[name, value]];
    }),
  );
};

for (const { what, button, edit, applied } of EXAMPLES) {
  test(`Quick filters: a reset the application prevents keeps ${what}`, async ({
    page,
  }) => {
    await openStory(
      page,
      "patterns-dataviews-controls-querybar-quick-filters--quick-filters",
    );
    await page.getByRole("button", { name: button, exact: true }).focus();
    await page.keyboard.press("Enter");
    const untouched = await readPanel(page);
    await edit(page);
    await expect.poll(() => readApplied(page)).toEqual(applied);
    const edited = await readPanel(page);
    expect(edited).not.toEqual(untouched);

    await page
      .locator("[popover]:popover-open form")
      .evaluate((form: HTMLFormElement) => {
        const reset = document.createElement("button");
        reset.type = "reset";
        reset.textContent = "Reset";
        form.append(reset);
        form.addEventListener("reset", (event) => event.preventDefault());
      });
    await page.getByRole("button", { name: "Reset", exact: true }).focus();
    await page.keyboard.press("Enter");

    // What the reset cleared would be gone before a later edit applies.
    await page.getByRole("button", { name: "deployed", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect
      .poll(() => readApplied(page))
      .toEqual({ ...applied, status: "deployed" });
    expect(await readPanel(page)).toEqual(edited);
  });
}
