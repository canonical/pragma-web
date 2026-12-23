// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import press from "./pressElement.js";

/** Press an element of a page that draws at once. */
const pressElement = (element: HTMLElement): void =>
  press(element, (work) => {
    work();
  });

const EVENTS = [
  "pointerdown",
  "mousedown",
  "focusin",
  "pointerup",
  "mouseup",
  "click",
];

describe("pressElement", () => {
  it("reports a press as a browser does, the focus moving on the way down", () => {
    const button = attachMarkup("<button><b>Save</b></button>")
      .firstElementChild as HTMLElement;
    const heard: string[] = [];
    for (const event of EVENTS) {
      button.addEventListener(event, () => heard.push(event));
    }
    pressElement(button.firstElementChild as HTMLElement);
    expect(heard).toEqual(EVENTS);
    expect(document.activeElement).toBe(button);
  });

  it("does not click what is disabled, nor what the press took away", () => {
    const page = attachMarkup("<button disabled>1</button><button>2</button>");
    const heard: string[] = [];
    for (const button of page.querySelectorAll("button")) {
      for (const event of EVENTS) {
        button.addEventListener(event, () =>
          heard.push(`${event} ${button.textContent}`),
        );
      }
    }
    const [disabled, leaving] = page.querySelectorAll("button");
    if (!disabled || !leaving) throw new Error("expected two buttons");
    pressElement(disabled);
    expect(heard).toEqual(["pointerdown 1", "pointerup 1"]);
    leaving.addEventListener("mouseup", () => leaving.remove());
    pressElement(leaving);
    expect(heard).not.toContain("click 2");
  });

  it("does not click what the press hid", () => {
    const button = attachMarkup("<button>Save</button>")
      .firstElementChild as HTMLElement;
    const heard: string[] = [];
    button.addEventListener("click", () => heard.push("click"));
    button.addEventListener("mousedown", () => {
      button.hidden = true;
    });
    pressElement(button);
    expect(heard).toEqual([]);
  });

  it("takes the focus off the last control on pressing a disabled one", () => {
    const page = attachMarkup("<button>1</button><button disabled>2</button>");
    const [first, disabled] = page.querySelectorAll("button");
    if (!first || !disabled) throw new Error("expected two buttons");
    first.focus();
    pressElement(disabled);
    expect(document.activeElement).toBe(document.body);
  });

  it("leaves the focus where the page keeps it, and drops it over nothing", () => {
    const page = attachMarkup("<button>Save</button><p>Text</p>");
    const [button, text] = Array.from(page.children) as [
      HTMLElement,
      HTMLElement,
    ];
    button.focus();
    text.addEventListener("mousedown", (event) => event.preventDefault(), {
      once: true,
    });
    pressElement(text);
    expect(document.activeElement).toBe(button);
    pressElement(text);
    expect(document.activeElement).toBe(document.body);
    text.tabIndex = -1;
    pressElement(text);
    expect(document.activeElement).toBe(text);
  });
});
