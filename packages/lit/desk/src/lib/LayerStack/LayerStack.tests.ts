import { afterEach, expect, it } from "vitest";
import "./LayerStack.js";

afterEach(() => document.body.replaceChildren());
async function mount() {
  const el = document.createElement("desk-layer-stack");
  el.layers = [
    {
      id: "a",
      label: "Promises",
      description: "An outcome",
      down: "refined by",
      up: "refines",
    },
    {
      id: "b",
      label: "Criteria",
      description: "A checkable fact",
      down: "unused",
    },
  ];
  document.body.append(el);
  await el.updateComplete;
  return el;
}
it("reads adjacent layers in both directions and omits dangling relations", async () => {
  const el = await mount();
  const root = el.shadowRoot!;
  expect(root.querySelectorAll(".plate")).toHaveLength(2);
  expect(root.querySelectorAll(".down")).toHaveLength(1);
  expect(root.querySelectorAll(".sr")[1].textContent).toBe(
    "Criteria refines Promises.",
  );
  expect(root.textContent).not.toContain("unused");
  el.layers = el.layers.slice(0, 1);
  await el.updateComplete;
  expect(root.querySelector(".up")).toBeNull();
  el.layers = [];
  await el.updateComplete;
  expect(root.querySelector("slot")).toBeTruthy();
});
it("synchronises a plate with its note and clears a repeated selection", async () => {
  const el = await mount();
  const root = el.shadowRoot!;
  const ids: string[] = [];
  el.addEventListener("layer-select", (e) =>
    ids.push((e as CustomEvent).detail.id),
  );
  root.querySelector<HTMLButtonElement>(".plate")!.click();
  await el.updateComplete;
  expect(el.selected).toBe("a");
  expect(root.querySelectorAll("[aria-pressed=true]")).toHaveLength(2);
  expect(root.querySelector("li[data-active=true]")?.id).toBe("note-0");
  root.querySelector<HTMLButtonElement>(".heading button")!.click();
  await el.updateComplete;
  expect(ids).toEqual(["a", undefined]);
  expect(root.querySelector("[aria-pressed=true]")).toBeNull();
});

it("keeps the first plate in front and previews the corresponding plate on focus", async () => {
  const el = await mount();
  const root = el.shadowRoot!;
  const levels = root.querySelectorAll<HTMLElement>(".level");
  expect(Number(levels[0].style.zIndex)).toBeGreaterThan(
    Number(levels[1].style.zIndex),
  );
  const button = root.querySelector<HTMLButtonElement>("#note-1 button")!;
  button.focus();
  await el.updateComplete;
  expect(levels[1].dataset.preview).toBe("true");
  expect(el.selected).toBeUndefined();
  button.blur();
  await el.updateComplete;
  expect(levels[1].dataset.preview).toBe("false");
});
