import { afterEach, expect, it } from "vitest";
import "./Search.js";

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

it("keeps local results while cancelling stale requests and handling errors", async () => {
  const el = document.createElement("desk-search");
  el.items = [
    { label: "Deployment", url: "guide" },
    { label: "Deployment", url: "javascript:void(0)" },
  ];
  let signal: AbortSignal | undefined;
  el.provider = async (query, options) => {
    if (query === "dep") {
      signal = options.signal;
      return [{ label: "Old result", url: "old" }];
    }
    throw new Error("offline");
  };
  document.body.append(el);
  await el.updateComplete;
  const field = el.shadowRoot?.querySelector("input");
  if (!field) throw Error("Missing input");
  for (const q of ["dep", "deploymetn"]) {
    field.value = q;
    field.dispatchEvent(new Event("input"));
  }
  await el.updateComplete;
  await el.updateComplete;
  expect(signal?.aborted).toBe(true);
  expect(el.shadowRoot?.textContent).toContain("unavailable");
  expect(el.shadowRoot?.querySelectorAll("a")).toHaveLength(1);
  field.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  await el.updateComplete;
  expect(field.value).toBe("");
});
it("cancels the pending search when detached and reconnects idle", async () => {
  const el = document.createElement("desk-search");
  let signal: AbortSignal | undefined;
  el.provider = async (_, options) => {
    signal = options.signal;
    return [];
  };
  document.body.append(el);
  await el.updateComplete;
  const field = el.shadowRoot!.querySelector("input")!;
  field.value = "hello";
  field.dispatchEvent(new Event("input"));
  el.remove();
  document.body.append(el);
  await el.updateComplete;
  expect(signal?.aborted).toBe(true);
  expect(field.value).toBe("");
  expect(el.shadowRoot?.querySelector("[role=status]")).toBeNull();
});
