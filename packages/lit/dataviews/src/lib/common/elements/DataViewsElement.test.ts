import { html } from "lit";
import { describe, expect, it } from "vitest";
import DataViewsElement from "./DataViewsElement.js";

class Counting extends DataViewsElement {
  draws = 0;

  protected override render() {
    this.draws += 1;
    return html`${this.draws}`;
  }
}
customElements.define("test-counting-element", Counting);

describe("DataViewsElement", () => {
  it("draws at once when told to, without waiting for its microtask", () => {
    const element = new Counting();
    document.body.append(element);
    expect(element.draws).toBe(0);

    element.performUpdate();

    expect(element.draws).toBe(1);
    expect(element.shadowRoot?.textContent).toBe("1");
    element.remove();
  });
});
