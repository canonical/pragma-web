import { html, LitElement } from "lit";
import { describe, expect, it } from "vitest";
import { drawPage, settlePage } from "../../../../../testing/index.js";
import ObserveController from "./ObserveController.js";

/** Something to observe, which counts who observes it now. */
class Observed {
  observers = 0;

  observe = (): (() => void) => {
    this.observers += 1;
    return () => {
      this.observers -= 1;
    };
  };
}

class Observing extends LitElement {
  observed: Observed | undefined = new Observed();

  constructor() {
    super();
    new ObserveController(this, () => this.observed);
  }
}
customElements.define("test-observing", Observing);

const draw = (): {
  page: HTMLElement;
  host: Observing;
  observed: Observed;
} => {
  const page = drawPage(html`<test-observing></test-observing>`);
  const host = page.querySelector<Observing>("test-observing");
  if (host?.observed === undefined) throw new Error("expected the host");
  return { page, host, observed: host.observed };
};

describe("ObserveController", () => {
  it("observes once the first drawing has ended, and only once however often its host is drawn", async () => {
    const { page, host, observed } = draw();
    expect(observed.observers).toBe(0);

    await settlePage(page);
    host.requestUpdate();
    await settlePage(page);

    expect(observed.observers).toBe(1);
  });

  it("stops as its host leaves the page, and observes again as it is put back", async () => {
    const { page, host, observed } = draw();
    await settlePage(page);

    host.remove();
    expect(observed.observers).toBe(0);

    page.append(host);
    expect(observed.observers).toBe(1);
  });

  it("follows what it reads after a drawing, and nothing once there is nothing", async () => {
    const { page, host, observed } = draw();
    await settlePage(page);
    const next = new Observed();

    host.observed = next;
    host.requestUpdate();
    await settlePage(page);
    expect([observed.observers, next.observers]).toEqual([0, 1]);

    host.observed = undefined;
    host.requestUpdate();
    await settlePage(page);
    expect(next.observers).toBe(0);
  });
});
