// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { assertInvariant } from "../../src/lib/bindings/index.js";
import standInDialogs from "./standInDialogs.js";

/** The one element a selector finds. */
const find = <TElement extends HTMLElement>(selector: string): TElement =>
  assertInvariant(
    document.querySelector<TElement>(selector),
    `the page holds ${selector}`,
  );

/** The button carrying a command. */
const findButton = (command: "show-modal" | "close"): HTMLButtonElement =>
  find(`button[command="${command}"]`);

/** Press a key; false when a listener prevented it. */
const pressKey = (on: EventTarget, key: string): boolean =>
  on.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      composed: true,
    }),
  );

/** A dialog named "Ask", opened by "Open" and closed by "Close". */
const drawDialog = (): HTMLDialogElement => {
  document.body.innerHTML = `
    <button type="button" commandfor="ask" command="show-modal">Open</button>
    <dialog id="ask" aria-label="Ask">
      <button type="button" disabled>Off</button>
      <button type="button" commandfor="ask" command="close">Close</button>
      <input aria-label="Name" />
    </dialog>`;
  return find("dialog");
};

beforeAll(() => {
  standInDialogs();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("standInDialogs", () => {
  it("installs once: a second call keeps the stand-ins", () => {
    const { showModal } = HTMLDialogElement.prototype;
    standInDialogs();
    expect(HTMLDialogElement.prototype.showModal).toBe(showModal);
  });

  it("opens from its command, focusing the first enabled control", () => {
    const dialog = drawDialog();
    findButton("show-modal").click();
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(findButton("close"));
  });

  it("focuses the autofocus element first", () => {
    const dialog = drawDialog();
    find("input").setAttribute("autofocus", "");
    dialog.showModal();
    expect(document.activeElement).toBe(find("input"));
  });

  it("throws when shown while already open", () => {
    const dialog = drawDialog();
    dialog.showModal();
    expect(() => dialog.showModal()).toThrow("The dialog is already open.");
  });

  it("closes from its command, returning the focus to the opener", () => {
    const dialog = drawDialog();
    const open = findButton("show-modal");
    let closes = 0;
    dialog.addEventListener("close", () => {
      closes += 1;
    });
    open.click();
    findButton("close").click();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(open);
    dialog.close();
    expect(closes).toBe(1);
  });

  it("leaves the focus on the body when the opener is gone", () => {
    const dialog = drawDialog();
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    dialog.showModal();
    opener.remove();
    dialog.close();
    expect(document.activeElement).toBe(document.body);
  });

  it("ignores disabled, prevented and dangling commands", () => {
    const dialog = drawDialog();
    const open = findButton("show-modal");
    open.disabled = true;
    open.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(dialog.open).toBe(false);
    open.disabled = false;
    open.addEventListener("click", (event) => event.preventDefault(), {
      once: true,
    });
    open.click();
    expect(dialog.open).toBe(false);
    open.setAttribute("commandfor", "nowhere");
    open.click();
    open.removeAttribute("commandfor");
    open.click();
    document.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(dialog.open).toBe(false);
  });

  it("does nothing for an open dialog's show-modal, or an unknown command", () => {
    const dialog = drawDialog();
    const open = findButton("show-modal");
    dialog.showModal();
    open.click();
    expect(dialog.open).toBe(true);
    open.setAttribute("command", "toggle");
    open.click();
    expect(dialog.open).toBe(true);
  });

  it("cancels the open dialog on Escape, unless the cancel is prevented", () => {
    const dialog = drawDialog();
    dialog.showModal();
    pressKey(document, "a");
    expect(dialog.open).toBe(true);
    dialog.addEventListener("cancel", (event) => event.preventDefault(), {
      once: true,
    });
    expect(pressKey(document, "Escape")).toBe(false);
    expect(dialog.open).toBe(true);
    pressKey(document, "Escape");
    expect(dialog.open).toBe(false);
  });

  it("leaves Escape alone with no dialog open, or once prevented", () => {
    const dialog = drawDialog();
    expect(pressKey(document, "Escape")).toBe(true);
    dialog.showModal();
    const name = find("input");
    name.addEventListener("keydown", (event) => event.preventDefault());
    pressKey(name, "Escape");
    expect(dialog.open).toBe(true);
  });

  it("opens, closes by Escape and returns the focus inside a shadow root", () => {
    const host = document.createElement("div");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `
      <button type="button" commandfor="ask" command="show-modal"><b>Open</b></button>
      <dialog id="ask"><input /></dialog>`;
    document.body.append(host);
    const dialog = root.querySelector("dialog");
    root.querySelector("b")?.click();
    expect(dialog?.open).toBe(true);
    expect(root.activeElement).toBe(root.querySelector("input"));
    pressKey(assertInvariant(root.activeElement, "a focus"), "Escape");
    expect(dialog?.open).toBe(false);
    expect(root.activeElement).toBe(root.querySelector("button"));
  });

  it("cancels the modal opened last, wherever each stands", () => {
    const first = drawDialog();
    const second = document.createElement("dialog");
    document.body.prepend(second);
    first.showModal();
    second.showModal();
    pressKey(document, "Escape");
    expect([first.open, second.open]).toEqual([true, false]);
    first.remove();
    expect(pressKey(document, "Escape")).toBe(true);
  });
});
