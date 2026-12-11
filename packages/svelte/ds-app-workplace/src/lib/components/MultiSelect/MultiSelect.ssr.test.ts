import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import MultiSelect from "./MultiSelect.svelte";
import { props } from "./test.fixtures.js";

describe("MultiSelect SSR", () => {
  it("renders a named, collapsed trigger and the initial checkbox state", () => {
    const page = render(MultiSelect, {
      props: { ...props, selected: ["design"] },
    });

    expect(
      page.getByRole("button", { name: "Discipline Design", expanded: false }),
    ).toBeDefined();
    expect(page.queryByRole("dialog")).toBeNull();
    expect(page.getAllByRole("dialog", { hidden: true })).toHaveLength(1);
    expect(
      page
        .getByRole("button", { name: "Discipline Design" })
        .getAttribute("aria-haspopup"),
    ).toBe("dialog");
    expect(
      page.getAllByRole("checkbox", { checked: true, hidden: true }),
    ).toHaveLength(1);
    expect(
      page.getAllByRole("checkbox", { checked: false, hidden: true }),
    ).toHaveLength(2);
  });

  it.each([
    [[], "All"],
    [["design", "product"], "2 selected"],
  ] as const)("summarizes %j as %s", (selected, summary) => {
    const page = render(MultiSelect, { props: { ...props, selected } });
    expect(
      page.getByRole("button", { name: `Discipline ${summary}` }),
    ).toBeDefined();
  });
});
