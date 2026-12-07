import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import MultiSelect from "./MultiSelect.svelte";
import { props } from "./test.fixtures.js";
import Fixture from "./test.fixtures.svelte";

describe("MultiSelect", () => {
  it("preserves hidden selections while filtering and toggles without closing", async () => {
    const onchange = vi.fn();
    const page = await render(Fixture, {
      ...props,
      selected: ["design"],
      onchange,
    });
    await page
      .getByRole("button", { name: "Discipline Design", exact: true })
      .click();
    const search = page.getByRole("searchbox", { name: props.searchLabel });
    await expect.element(search).toHaveFocus();
    await search.fill(" GIN ");
    await expect
      .element(page.getByRole("checkbox", { name: "Design" }))
      .not.toBeInTheDocument();

    const engineering = page.getByRole("checkbox", { name: "Engineering" });
    await engineering.click();
    expect(onchange).toHaveBeenLastCalledWith(["design", "engineering"]);
    await expect.element(engineering).toBeChecked();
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
    expect(onchange).toHaveBeenLastCalledWith(["design"]);
    await expect.element(engineering).not.toBeChecked();
  });

  it("supports arrow navigation, Space, Escape and reopening with a clean search", async () => {
    const page = await render(Fixture, props);
    const trigger = page.getByRole("button", { name: /^Discipline / });
    await userEvent.tab();
    await expect.element(trigger).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    const search = page.getByRole("searchbox", { name: props.searchLabel });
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
      .toHaveTextContent(props.noMatchesLabel);
    await userEvent.tab();
    await expect
      .element(page.getByRole("button", { name: "Next control" }))
      .toHaveFocus();
    await expect.element(search).not.toBeInTheDocument();
  });

  it("announces the match count while searching", async () => {
    const page = await render(Fixture, props);
    await page.getByRole("button", { name: "Discipline All" }).click();
    const search = page.getByRole("searchbox");
    const status = page.getByRole("status");

    await search.fill("eng");
    await expect.element(status).toHaveTextContent("1 result");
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

  it("keeps checkboxes in sync when the consumer does not accept a change", async () => {
    const onchange = vi.fn();
    const page = await render(MultiSelect, { ...props, onchange });
    await page.getByRole("button", { name: "Discipline All" }).click();
    const design = page.getByRole("checkbox", { name: "Design" });
    await design.click();
    expect(onchange).toHaveBeenCalledWith(["design"]);
    await expect.element(design).not.toBeChecked();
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
