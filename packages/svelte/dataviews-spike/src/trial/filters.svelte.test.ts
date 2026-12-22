import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, expect, it } from "vitest";
import createMachineProvider from "./createMachineProvider.js";
import FiltersRoot from "./FiltersRoot.fixtures.svelte";

let app: Record<string, unknown>;
let provider: ReturnType<typeof createMachineProvider>;
beforeEach(() => {
  document.body.innerHTML = "";
  provider = createMachineProvider("size=5");
  app = mount(FiltersRoot, { target: document.body, props: { provider } });
  flushSync();
});
afterEach(() => unmount(app));

const read = () => provider.store.query.state.get().slice.filter;
const fire = (element: Element, type: string) => {
  element.dispatchEvent(new Event(type, { bubbles: true }));
  flushSync();
};

it("takes the number, and the nothing, Svelte binds a number input with", () => {
  const input = document.querySelector("input") as HTMLInputElement;
  const says = () => document.querySelector("output")?.textContent;
  input.value = "8";
  fire(input, "input");
  expect(read()).toEqual([
    { field: "spec.cores", operator: "gte", operands: [8] },
  ]);
  expect(says()).toBe("applied");
  input.value = "";
  fire(input, "input");
  expect(says()).toBe("incomplete");
});

it("binds a multiple select to the applied options, both ways", () => {
  const select = document.querySelector("select") as HTMLSelectElement;
  const option = (at: number) => select.options[at] as HTMLOptionElement;
  option(1).selected = true;
  fire(select, "change");
  option(0).selected = true;
  fire(select, "change");
  expect(read()).toMatchObject([{ field: "status", operator: "isAny" }]);
  expect(new Set(read()[0]?.operands)).toEqual(new Set(["failed", "running"]));
  provider.store.query.clear(["filter"]);
  flushSync();
  expect(select.selectedOptions).toHaveLength(0);
  provider.store.query.setPredicate({
    field: "status",
    operator: "isAny",
    operands: ["pending"],
  });
  flushSync();
  expect(select.value).toBe("pending");
  option(2).selected = false;
  fire(select, "change");
  expect(read()).toEqual([]);
});

it("binds a group of checkboxes the same way", () => {
  const boxes = [
    ...document.querySelectorAll<HTMLInputElement>("[type=checkbox]"),
  ];
  for (const box of boxes.slice(0, 2)) {
    box.checked = true;
    fire(box, "change");
  }
  expect(read()[0]?.operands).toHaveLength(2);
  provider.store.query.clear(["filter"]);
  flushSync();
  expect(boxes.map(({ checked }) => checked)).toEqual([false, false, false]);
});
