import { afterEach, describe, expect, it, vi } from "vitest";
import findFramedPage from "./findFramedPage.js";

/** A document as a frame holds it, at one state of its loading. */
const parse = (state: DocumentReadyState, body: string): Document => {
  const page = document.body.appendChild(document.createElement("iframe"))
    .contentDocument as Document;
  page.body.innerHTML = body;
  Object.defineProperty(page, "readyState", { value: state });
  return page;
};

/** A canvas whose frame holds one document after another. */
const frame = (first: Document) => {
  const canvas = document.createElement("div");
  const element = canvas.appendChild(document.createElement("iframe"));
  let held = first;
  let reads = 0;
  Object.defineProperty(element, "contentDocument", {
    get: () => {
      reads += 1;
      return held;
    },
  });
  return {
    canvas,
    countReads: () => reads,
    load: (next: Document) => {
      held = next;
    },
  };
};

describe("findFramedPage", () => {
  afterEach(() => document.body.replaceChildren());

  it("waits for the whole page, not for the first of it", async () => {
    const { canvas, countReads, load } = frame(
      parse("loading", "<main></main>"),
    );
    let answered = false;
    const found = findFramedPage(canvas).then((page) => {
      answered = true;
      return page;
    });

    // It asks again only where the first answer would not do.
    await vi.waitFor(() => expect(countReads()).toBeGreaterThan(1));
    expect(answered).toBe(false);

    load(parse("complete", '<main><a href="/next">Next page</a></main>'));
    const page = await found;
    expect(page.getByRole("link", { name: "Next page" })).toHaveProperty(
      "pathname",
      "/next",
    );
  });

  it("waits past the empty document a frame starts with", async () => {
    const { canvas, load } = frame(parse("complete", ""));
    const found = findFramedPage(canvas);

    load(parse("complete", "<button>Go</button>"));

    expect((await found).getByRole("button").textContent).toBe("Go");
  });
});
