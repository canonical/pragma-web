// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import createComposedTree from "./createComposedTree.js";

/**
 * A page of two buttons around a host whose shadow tree holds a row with a
 * button, a slot and a region, and whose light tree holds a slotted button.
 */
const draw = () => {
  document.body.innerHTML = `<button id="before">before</button><section id="host" class="bar"><button id="slotted">slotted</button></section><button id="after">after</button>`;
  const host = document.querySelector("#host") as HTMLElement;
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<table aria-rowcount="3"><tr aria-rowindex="2"><td><button id="inner">inner</button></td></tr></table><slot></slot><div class="region"></div>`;
  const find = (id: string): HTMLElement =>
    (document.getElementById(id) ?? root.getElementById(id)) as HTMLElement;
  return { host, root, find };
};

describe("createComposedTree", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("answers as the document does in a page without shadow roots", () => {
    document.body.innerHTML = `<form class="outer"><input id="one"><button id="two">two</button></form>`;
    const tree = createComposedTree();
    const two = document.querySelector("#two") as HTMLElement;
    two.focus();

    expect(tree.queryAll("input, button")).toEqual([
      ...document.querySelectorAll("input, button"),
    ]);
    expect(tree.query("#two")).toBe(two);
    expect(tree.query("#none")).toBeNull();
    expect(tree.readActive()).toBe(document.activeElement);
    expect(tree.closest(two, ".outer")).toBe(two.closest(".outer"));
    expect(tree.closest(two, ".none")).toBeNull();
    expect(tree.contains(document.body, two)).toBe(true);
    expect(tree.contains(two, document.body)).toBe(false);
  });

  it("finds what a shadow tree holds, in the order the page shows it", () => {
    const { find } = draw();
    const tree = createComposedTree();

    expect(tree.queryAll("button").map(({ id }) => id)).toEqual([
      "before",
      "inner",
      "slotted",
      "after",
    ]);
    expect(tree.query("#inner")).toBe(find("inner"));
    expect(tree.queryAll("button", find("host")).map(({ id }) => id)).toEqual([
      "inner",
      "slotted",
    ]);
  });

  it("reads the focus inside a shadow tree, where the document names the host", () => {
    const { host, find } = draw();
    const tree = createComposedTree();

    find("inner").focus();

    expect(document.activeElement).toBe(host);
    expect(tree.readActive()).toBe(find("inner"));
  });

  it("looks outwards and inwards across a shadow tree's edge, through a slot too", () => {
    const { host, find } = draw();
    const tree = createComposedTree();

    expect(tree.closest(find("inner"), "[aria-rowindex]")).toBe(
      find("inner").closest("tr"),
    );
    expect(tree.closest(find("inner"), ".bar")).toBe(host);
    expect(tree.closest(find("slotted"), "slot")).not.toBeNull();
    expect(tree.contains(host, find("inner"))).toBe(true);
    expect(tree.contains(host, find("slotted"))).toBe(true);
    expect(tree.contains(host, find("after"))).toBe(false);
    expect(tree.contains(host, null)).toBe(false);
  });

  it("reads the innermost element at a point", () => {
    const { host, root, find } = draw();
    const tree = createComposedTree();
    document.elementFromPoint = () => host;
    root.elementFromPoint = () => find("inner");

    expect(tree.readElementAt(1, 1)).toBe(find("inner"));

    root.elementFromPoint = () => null;
    expect(tree.readElementAt(1, 1)).toBe(host);
    document.elementFromPoint = () => null;
    expect(tree.readElementAt(1, 1)).toBeNull();
  });

  it("tells of what is added anywhere, in a shadow tree made later too, and of no comment", async () => {
    const { root } = draw();
    const tree = createComposedTree();
    const told: string[] = [];
    tree.watchAdditions((node) => told.push(node.textContent ?? ""));

    root
      .querySelector(".region")
      ?.append(
        document.createComment("mark"),
        Object.assign(document.createElement("p"), { textContent: "said" }),
      );
    const later = document.createElement("div");
    later.attachShadow({ mode: "open" });
    document.body.append(later);
    await Promise.resolve();
    later.shadowRoot?.append("later");
    await Promise.resolve();

    expect(told).toEqual(["said", "", "later"]);
  });

  it("reads a frame's page as part of the page that shows it", () => {
    document.body.innerHTML = `<button id="before">before</button><div class="story"><iframe></iframe></div>`;
    const frame = document.querySelector("iframe") as HTMLIFrameElement;
    const framed = frame.contentDocument as Document;
    framed.body.innerHTML = `<form class="filters"><input id="inside"></form>`;
    const host = framed.body.appendChild(framed.createElement("section"));
    host.attachShadow({
      mode: "open",
    }).innerHTML = `<button id="deep">deep</button>`;
    const inside = framed.querySelector("#inside") as HTMLElement;
    const deep = host.shadowRoot?.querySelector("#deep") as HTMLElement;
    const tree = createComposedTree();

    expect(tree.queryAll("button, input").map(({ id }) => id)).toEqual([
      "before",
      "inside",
      "deep",
    ]);
    expect(tree.closest(deep, ".story")).toBe(document.querySelector(".story"));
    expect(tree.contains(frame, inside)).toBe(true);
    // No element of the frame's page has the focus: the frame has it.
    frame.focus();
    expect(tree.readActive()).toBe(frame);
    deep.focus();
    expect(tree.readActive()).toBe(deep);
  });

  it("tells of what is added in a frame's page", async () => {
    document.body.innerHTML = `<iframe></iframe>`;
    const framed = (document.querySelector("iframe") as HTMLIFrameElement)
      .contentDocument as Document;
    const told: string[] = [];
    createComposedTree().watchAdditions((node) => {
      told.push(node.nodeName);
    });

    framed.body.append(framed.createElement("output"));

    await vi.waitFor(() => expect(told).toEqual(["OUTPUT"]));
  });
});
