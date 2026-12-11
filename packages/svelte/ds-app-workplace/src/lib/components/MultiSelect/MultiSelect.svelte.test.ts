import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import MultiSelect from "./MultiSelect.svelte";
import { props } from "./test.fixtures.js";
import Fixture from "./test.fixtures.svelte";

const longOptions = Array.from({ length: 60 }, (_, i) => ({
  value: String(i),
  label: `Choice ${i}`,
}));

describe("MultiSelect", () => {
  it("shows supplied counts as descriptions without renaming choices", async () => {
    const page = await render(MultiSelect, {
      ...props,
      options: [
        { value: "design", label: "Design", count: 42 },
        { value: "engineering", label: "Engineering", count: 1 },
        { value: "product", label: "Product" },
      ],
    });
    await page.getByRole("button", { name: "Discipline All" }).click();
    await expect.element(page.getByText("42", { exact: true })).toBeVisible();
    await expect.element(page.getByText("1", { exact: true })).toBeVisible();
    await expect
      .element(page.getByRole("checkbox", { name: "Design", exact: true }))
      .toHaveAccessibleDescription("42 items");
    await expect
      .element(page.getByRole("checkbox", { name: "Engineering", exact: true }))
      .toHaveAccessibleDescription("1 item");
    await expect
      .element(page.getByRole("checkbox", { name: "Product", exact: true }))
      .toHaveAccessibleDescription("");
  });

  it("preserves hidden selections while filtering and applies them on close", async () => {
    const onchange = vi.fn();
    const page = await render(Fixture, {
      ...props,
      selected: ["design"],
      onchange,
    });
    await page
      .getByRole("button", { name: "Discipline Design", exact: true })
      .click();
    const search = page.getByRole("searchbox");
    await expect.element(search).toHaveFocus();
    await search.fill(" GIN ");
    await expect
      .element(page.getByRole("checkbox", { name: "Design" }))
      .not.toBeInTheDocument();

    const engineering = page.getByRole("checkbox", { name: "Engineering" });
    await engineering.click();
    await expect.element(engineering).toBeChecked();
    expect(onchange).not.toHaveBeenCalled();
    await expect
      .element(
        page.getByRole("button", {
          name: "Discipline Design",
          exact: true,
          expanded: true,
        }),
      )
      .toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(onchange).toHaveBeenCalledOnce();
    expect(onchange).toHaveBeenLastCalledWith(["design", "engineering"]);
    await expect
      .element(
        page.getByRole("button", {
          name: "Discipline 2 selected",
          expanded: false,
        }),
      )
      .toHaveFocus();

    await userEvent.keyboard("{ArrowDown}");
    await engineering.click();
    await expect.element(engineering).not.toBeChecked();
    await userEvent.keyboard("{Escape}");
    expect(onchange).toHaveBeenLastCalledWith(["design"]);
  });

  it("supports arrow navigation, Space, Escape and reopening with a clean search", async () => {
    const page = await render(Fixture, props);
    const trigger = page.getByRole("button", { name: /^Discipline / });
    await userEvent.tab();
    await expect.element(trigger).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    const search = page.getByRole("searchbox");
    await expect.element(search).toHaveFocus();

    await search.fill("Eng");
    const engineering = page.getByRole("checkbox", { name: "Engineering" });
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect.element(engineering).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect.element(engineering).toBeChecked();
    await userEvent.keyboard("{ArrowUp}");
    await expect.element(search).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect.element(trigger).toHaveFocus();
    await expect.element(search).not.toBeInTheDocument();

    await userEvent.keyboard("{Enter}");
    await expect.element(search).toHaveValue("");
    await expect
      .element(page.getByRole("checkbox", { name: "Design" }))
      .not.toBeChecked();
  });

  it("announces no matches and closes when focus leaves", async () => {
    const page = await render(Fixture, props);
    await page.getByRole("button", { name: "Discipline All" }).click();
    const search = page.getByRole("searchbox");
    await expect.element(search).toHaveFocus();
    await search.fill("unknown");
    await expect
      .element(page.getByRole("status"))
      .toHaveTextContent("No matching options");
    await userEvent.tab();
    await expect
      .element(page.getByRole("button", { name: "Next control" }))
      .toHaveFocus();
    await expect.element(search).not.toBeInTheDocument();
  });

  it("closes and applies the draft when focus leaves to the document body", async () => {
    const onchange = vi.fn();
    const page = await render(MultiSelect, { ...props, onchange });
    await page.getByRole("button", { name: "Discipline All" }).click();
    const engineering = page.getByRole("checkbox", { name: "Engineering" });
    await engineering.click();

    (document.activeElement as HTMLElement).blur();

    await expect.element(engineering).not.toBeInTheDocument();
    expect(onchange).toHaveBeenCalledWith(["engineering"]);
  });

  it("tabs through the filtered choices and applies on reaching the next control", async () => {
    const onchange = vi.fn();
    const page = await render(Fixture, { ...props, onchange });
    await page.getByRole("button", { name: "Discipline All" }).click();
    await page.getByRole("searchbox").fill("eng");
    const engineering = page.getByRole("checkbox", { name: "Engineering" });
    await userEvent.tab();
    await expect.element(engineering).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(onchange).not.toHaveBeenCalled();
    await userEvent.tab();
    await expect
      .element(page.getByRole("button", { name: "Clear selection" }))
      .toHaveFocus();
    await userEvent.tab();
    await expect
      .element(page.getByRole("button", { name: "Next control" }))
      .toHaveFocus();
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    expect(onchange).toHaveBeenCalledExactlyOnceWith(["engineering"]);
  });

  it("tabs directly into a scrolling list and back to the active choice from Clear", async () => {
    const page = await render(Fixture, {
      ...props,
      options: longOptions,
      selected: ["0"],
    });
    await page.getByRole("button", { name: "Discipline Choice 0" }).click();
    await expect.element(page.getByRole("searchbox")).toHaveFocus();
    await userEvent.tab();
    await expect
      .element(page.getByRole("checkbox", { name: "Choice 0" }))
      .toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    const second = page.getByRole("checkbox", {
      name: "Choice 1",
      exact: true,
    });
    await expect.element(second).toHaveFocus();
    await userEvent.tab();
    await expect
      .element(page.getByRole("button", { name: "Clear selection" }))
      .toHaveFocus();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await expect.element(second).toHaveFocus();
  });

  it("tabs into the first visible match when search hides the active option", async () => {
    const page = await render(Fixture, props);
    await page.getByRole("button", { name: "Discipline All" }).click();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{Shift>}{Tab}{/Shift}");
    const search = page.getByRole("searchbox");
    await expect.element(search).toHaveFocus();
    await search.fill("product");
    await userEvent.tab();
    await expect
      .element(page.getByRole("checkbox", { name: "Product" }))
      .toHaveFocus();
    await userEvent.tab();
    await expect
      .element(page.getByRole("button", { name: "Next control" }))
      .toHaveFocus();
  });

  it("tabs backwards within the panel, then applies and focuses the trigger", async () => {
    const onchange = vi.fn();
    const page = await render(Fixture, { ...props, onchange });
    const trigger = page.getByRole("button", { name: /^Discipline / });
    await trigger.click();
    await page.getByRole("checkbox", { name: "Design" }).click();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await expect.element(page.getByRole("searchbox")).toHaveFocus();
    expect(onchange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await expect.element(trigger).toHaveFocus();
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    expect(onchange).toHaveBeenCalledExactlyOnceWith(["design"]);
  });

  it("treats duplicate selected values as one choice", async () => {
    const onchange = vi.fn();
    const page = await render(Fixture, {
      ...props,
      selected: ["design", "design"],
      onchange,
    });
    const trigger = page.getByRole("button", { name: "Discipline Design" });
    await trigger.click();
    await trigger.click();
    expect(onchange).not.toHaveBeenCalled();
    await trigger.click();
    await page.getByRole("checkbox", { name: "Engineering" }).click();
    await trigger.click();
    expect(onchange).toHaveBeenCalledExactlyOnceWith(["design", "engineering"]);
  });

  it("stays open when a press lands on a non-focusable part of the panel", async () => {
    const onchange = vi.fn();
    const page = await render(MultiSelect, { ...props, onchange });
    await page.getByRole("button", { name: "Discipline All" }).click();
    await page.getByRole("checkbox", { name: "Engineering" }).click();
    const search = page.getByRole("searchbox");
    await search.fill("unknown");

    await page.getByRole("status").click();
    await new Promise((resolve) => setTimeout(resolve));

    await expect.element(search).toBeInTheDocument();
    expect(onchange).not.toHaveBeenCalled();
  });

  it("returns focus to search after clearing without repeating the panel description on the field", async () => {
    const page = await render(Fixture, { ...props, selected: ["design"] });
    await page.getByRole("button", { name: "Discipline Design" }).click();
    await page.getByRole("button", { name: "Clear selection" }).click();
    const search = page.getByRole("searchbox", { name: "Search options" });
    await expect.element(search).toHaveFocus();
    await expect.element(search).toHaveAccessibleDescription("");
    await expect
      .element(page.getByText("Selection cleared."))
      .toBeInTheDocument();
  });

  it("updates the match count without changing the panel instructions", async () => {
    const keyboardInstructions = "Press Tab to reach the options.";
    const page = await render(Fixture, { ...props, keyboardInstructions });
    await page.getByRole("button", { name: "Discipline All" }).click();
    const search = page.getByRole("searchbox");
    const status = page.getByRole("status");
    const panel = page.getByRole("dialog");

    await search.fill("unknown");
    await expect.element(status).toHaveTextContent("No matching options");
    await expect
      .element(panel)
      .toHaveAccessibleDescription(keyboardInstructions);
    await search.fill("eng");
    await expect.element(status).toHaveTextContent("1 result");
    await expect
      .element(panel)
      .toHaveAccessibleDescription(keyboardInstructions);
    await search.fill("");
    await expect.element(status).toHaveTextContent("");
  });

  it("lists the selection first and keeps the order until the panel closes", async () => {
    const page = await render(Fixture, { ...props, selected: ["product"] });
    const trigger = page.getByRole("button", { name: /^Discipline / });
    const names = () =>
      page
        .getByRole("checkbox")
        .elements()
        .map((box) => box.closest("label")?.textContent?.trim());

    await trigger.click();
    expect(names()).toEqual(["Product", "Design", "Engineering"]);
    await page.getByRole("checkbox", { name: "Engineering" }).click();
    expect(names()).toEqual(["Product", "Design", "Engineering"]);
    await userEvent.keyboard("{Escape}");
    await trigger.click();
    expect(names()).toEqual(["Engineering", "Product", "Design"]);
  });

  it("applies only a changed selection and reflects the consumer's value when reopened", async () => {
    const onchange = vi.fn();
    const page = await render(MultiSelect, { ...props, onchange });
    const trigger = page.getByRole("button", { name: "Discipline All" });
    const design = page.getByRole("checkbox", { name: "Design" });

    await trigger.click();
    await design.click();
    await design.click();
    await userEvent.keyboard("{Escape}");
    expect(onchange).not.toHaveBeenCalled();

    await trigger.click();
    await design.click();
    await userEvent.keyboard("{Escape}");
    expect(onchange).toHaveBeenCalledWith(["design"]);
    await trigger.click();
    await expect.element(design).not.toBeChecked();
  });

  it("preserves an external selection when the panel closes without edits", async () => {
    const onchange = vi.fn();
    const page = await render(Fixture, { ...props, onchange });
    await page.getByRole("button", { name: "Discipline All" }).click();
    await page.rerender({ selected: ["design"] });
    await expect
      .element(
        page.getByRole("button", { name: "Discipline Design", expanded: true }),
      )
      .toBeVisible();

    await userEvent.keyboard("{Escape}");
    expect(onchange).not.toHaveBeenCalled();
    await expect
      .element(
        page.getByRole("button", {
          name: "Discipline Design",
          expanded: false,
        }),
      )
      .toHaveFocus();
  });

  it("does not open when disabled or loading", async () => {
    const disabledPage = await render(MultiSelect, {
      ...props,
      disabled: true,
    });
    await expect.element(disabledPage.getByRole("button")).toBeDisabled();
    await disabledPage.unmount();

    const loadingPage = await render(MultiSelect, {
      ...props,
      loading: true,
      loadingLabel: "Loading disciplines",
    });
    await userEvent.tab();
    await expect.element(loadingPage.getByRole("button")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect
      .element(loadingPage.getByRole("searchbox"))
      .not.toBeInTheDocument();
  });
});
