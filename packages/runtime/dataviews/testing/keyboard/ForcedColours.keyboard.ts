/**
 * What must still be seen once the system replaces the page's colours, over
 * the built Storybook: a checkbox's state, where focus is, and a column's
 * resize handle. Each is read as a picture, since a computed colour does not
 * say what forced colours leave on the screen.
 *
 * Necessary evidence, not a conformance claim: it runs in the engine's own
 * emulation of forced colours, not in a system's high-contrast theme.
 */

import { expect, type Locator, type Page, test } from "playwright/test";
import openStory from "./openStory.js";

/**
 * How far around a control its picture reaches: past its own focus outline,
 * and short of the outline of the control a row above or below.
 */
const MARGIN = 3;

type Box = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

const readBox = async (control: Locator): Promise<Box> => {
  const box = await control.boundingBox();
  if (box === null) {
    throw new Error("expected the control on the page");
  }
  return box;
};

/** A picture of a control and what is drawn just around it. */
const draw = async (page: Page, control: Locator): Promise<string> => {
  const { x, y, width, height } = await readBox(control);
  const picture = await page.screenshot({
    clip: {
      x: x - MARGIN,
      y: y - MARGIN,
      width: width + 2 * MARGIN,
      height: height + 2 * MARGIN,
    },
  });
  return picture.toString("base64");
};

const CONNECTED_PARTS = "documentation-guides-composition--connected-parts";

test.describe("Forced colours", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
  });

  test("Composition ConnectedParts: a box looks different unchecked, checked and mixed", async ({
    page,
  }) => {
    await openStory(page, CONNECTED_PARTS);
    const all = page.getByRole("checkbox", {
      name: "Select all displayed machines",
    });
    const alder = page.getByRole("checkbox", {
      name: "Select alder.example.com",
    });
    const birch = page.getByRole("checkbox", {
      name: "Select birch.example.com",
    });
    // Each box is pictured before it ever takes focus, its state changed
    // through another: what is left of a focus ring is not the state's.
    await expect(all).toHaveJSProperty("indeterminate", true);
    const mixed = await draw(page, all);
    const unchecked = await draw(page, alder);
    await birch.press("Space");
    await expect(all).toHaveJSProperty("indeterminate", false);
    expect(await draw(page, all)).not.toBe(mixed);
    expect(await draw(page, alder)).toBe(unchecked);
    await all.press("Space");
    await expect(alder).toBeChecked();
    expect(await draw(page, alder)).not.toBe(unchecked);
  });

  test("Composition ConnectedParts: focus shows on a checked box, a mixed one and a select", async ({
    page,
  }) => {
    await openStory(page, CONNECTED_PARTS);
    for (const control of [
      page.getByRole("checkbox", { name: "Select birch.example.com" }),
      page.getByRole("checkbox", { name: "Select all displayed machines" }),
      page
        .getByRole("navigation", { name: "Pagination" })
        .getByRole("combobox")
        .first(),
    ]) {
      // Reached by the keyboard, so the browser shows a focus indicator.
      await control.focus();
      await page.keyboard.press("Shift+Tab");
      await expect(control).not.toBeFocused();
      const resting = await draw(page, control);
      await page.keyboard.press("Tab");
      await expect(control).toBeFocused();
      expect(await draw(page, control)).not.toBe(resting);
    }
  });

  test("DataTable Resizable: a handle shows its mark at rest, and another under the pointer", async ({
    page,
  }) => {
    await openStory(page, "patterns-dataviews-renderers-datatable--resizable");
    const { x, y, width, height } = await readBox(
      page.getByRole("separator").first(),
    );
    const third = width / 3;
    /** One third of the handle, clear of the header's own borders. */
    const drawThird = async (at: number): Promise<string> => {
      const picture = await page.screenshot({
        clip: {
          x: x + at * third,
          y: y + MARGIN,
          width: third,
          height: height - 2 * MARGIN,
        },
      });
      return picture.toString("base64");
    };
    await page.mouse.move(0, 0);
    const mark = await drawThird(1);
    expect(mark).not.toBe(await drawThird(0));
    await page.mouse.move(x + width / 2, y + height / 2);
    expect(await drawThird(1)).not.toBe(mark);
  });
});
