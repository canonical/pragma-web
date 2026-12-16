import { afterEach, describe, expect, it } from "vitest";
import "./RequestStack.js";
import { arrange, readMessage } from "./sequence.js";

describe("request notation", () => {
  it("keeps labels intact and distinguishes each interaction", () => {
    expect(readMessage("A -> B: write: part two")).toEqual({
      from: "A",
      to: "B",
      label: "write: part two",
      kind: "call",
    });
    expect(readMessage("B --> A: done").kind).toBe("response");
    expect(readMessage("B: save").kind).toBe("own");
    expect(readMessage("Note: retry on timeout").kind).toBe("note");
    expect(readMessage("Keep this line").label).toBe("Keep this line");
  });
  it("orders implicit layers by first appearance and resolves a short reference", () => {
    const result = arrange(
      [
        "API -> Queue (messages): save",
        "Queue -> Worker: enqueue",
        "Worker --> API: done",
      ].map(readMessage),
      [],
    );
    expect(result.lanes).toEqual(["API", "Queue (messages)", "Worker"]);
    expect(result.messages[1].origin).toBe(1);
    expect(result.messages[2].destination).toBe(0);
  });
  it("preserves explicit order and ambiguous names", () => {
    const result = arrange(
      ["App -> API: read", "API -> App: send"].map(readMessage),
      ["API (new)", "API (old)", "App"],
    );
    expect(result.lanes).toEqual(["API (new)", "API (old)", "App", "API"]);
  });
});

describe("desk-request-stack", () => {
  afterEach(() => document.body.replaceChildren());
  it("draws calls and responses in their direction and retains local actions", async () => {
    const el = document.createElement("desk-request-stack");
    el.innerHTML =
      "<ol><li>A → B: hello</li><li>B: save</li><li>B ⇢ A: ok</li><li>Note: complete</li></ol>";
    document.body.append(el);
    await el.updateComplete;
    const root = el.shadowRoot;
    expect(root?.querySelectorAll(".arrow")).toHaveLength(2);
    expect(
      root
        ?.querySelector("li[data-kind=response] .arrow")
        ?.getAttribute("data-reverse"),
    ).toBe("true");
    expect(root?.querySelectorAll(".marker")).toHaveLength(2);
    expect(el.querySelectorAll("li")).toHaveLength(4);
    root?.querySelector<HTMLButtonElement>("nav button:last-child")?.click();
    await el.updateComplete;
    expect(root?.querySelectorAll(".transcript li")).toHaveLength(4);
    expect(root?.querySelector(".transcript")?.textContent).toContain(
      "B answers A",
    );
  });
  it("reacts to edited preformatted messages and restores the fallback", async () => {
    const el = document.createElement("desk-request-stack");
    document.body.append(el);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector("slot")).toBeTruthy();
    el.innerHTML = "<pre>App: load\nApp -> Server: request</pre>";
    await new Promise((resolve) => setTimeout(resolve, 10));
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll(".sequence li")).toHaveLength(2);
    el.steps = [{ label: "Manual note", kind: "note" }];
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll(".sequence li")).toHaveLength(1);
    expect(el.shadowRoot?.textContent).toContain("Manual note");
    el.steps = undefined;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll(".sequence li")).toHaveLength(2);
  });
  it("runs a self-call on its own lane", async () => {
    const el = document.createElement("desk-request-stack");
    el.steps = [{ from: "Cache", to: "Cache", label: "Evict stale entries" }];
    document.body.append(el);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector("li")?.getAttribute("data-kind")).toBe(
      "own",
    );
  });
});
