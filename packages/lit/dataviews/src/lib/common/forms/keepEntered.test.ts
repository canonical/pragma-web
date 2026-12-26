import { attachMarkup } from "@canonical/dataviews-core/testing";
import { describe, expect, it, vi } from "vitest";
import keepEntered from "./keepEntered.js";

const FORM = `<form>
  <input name="q" value="web" />
  <input name="ready" type="checkbox" />
  <select name="size"><option selected>5</option><option>10</option></select>
</form>`;

describe("keepEntered", () => {
  it("keeps nothing where each control holds what its markup gave it", () => {
    const page = attachMarkup(FORM);

    expect(keepEntered(page)).toBeUndefined();
    page.remove();
  });

  it("gives back what was typed, ticked and chosen, and tells of each edit", () => {
    const page = attachMarkup(FORM);
    const [text, box] = page.querySelectorAll("input");
    const select = page.querySelector("select");
    if (text === undefined || box === undefined || select === null) {
      throw new Error("expected the form's controls");
    }
    text.value = "birch";
    box.checked = true;
    select.value = "10";
    const told = vi.fn();
    page.addEventListener("input", ({ target }) => told("input", target));
    page.addEventListener("change", ({ target }) => told("change", target));

    const giveBack = keepEntered(page);
    // A first drawing writes the applied values over the reader's.
    text.value = "web";
    box.checked = false;
    select.value = "5";
    giveBack?.();

    expect([text.value, box.checked, select.value]).toEqual([
      "birch",
      true,
      "10",
    ]);
    expect(told.mock.calls).toEqual([
      ["input", text],
      ["change", text],
      ["input", box],
      ["change", box],
      ["input", select],
      ["change", select],
    ]);
    page.remove();
  });

  it("keeps nothing of a half-typed date, which reads as emptied and is not", () => {
    const page = attachMarkup(`<input type="date" value="2026-03-01" />`);
    const date = page.querySelector("input");
    if (date === null) throw new Error("expected the date");
    date.value = "";
    expect(keepEntered(page)).toBeDefined();

    Object.defineProperty(date, "validity", { value: { badInput: true } });

    expect(keepEntered(page)).toBeUndefined();
    page.remove();
  });

  it("tells which controls the reader had left, the one they are in last", () => {
    const page = attachMarkup(FORM);
    const [text, box] = page.querySelectorAll("input");
    const select = page.querySelector("select");
    if (text === undefined || box === undefined || select === null) {
      throw new Error("expected the form's controls");
    }
    text.value = "birch";
    text.focus();
    box.checked = true;
    select.value = "10";
    const told = vi.fn();
    page.addEventListener("change", ({ target }) => told("change", target));

    const giveBack = keepEntered(page, (control) => told("left", control));
    // Where the focus went since says nothing of who typed where.
    box.focus();
    giveBack?.();

    expect(told.mock.calls).toEqual([
      ["change", box],
      ["left", box],
      ["change", select],
      ["left", select],
      ["change", text],
    ]);
    page.remove();
  });

  it("leaves a control that left the page alone", () => {
    const page = attachMarkup(FORM);
    const text = page.querySelector("input");
    if (text === null) throw new Error("expected the input");
    text.value = "birch";
    const told = vi.fn();
    text.addEventListener("input", told);

    const giveBack = keepEntered(page);
    text.remove();
    text.value = "web";
    giveBack?.();

    expect(text.value).toBe("web");
    expect(told).not.toHaveBeenCalled();
    page.remove();
  });
});
