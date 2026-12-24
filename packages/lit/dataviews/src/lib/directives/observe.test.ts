import { html, LitElement, render } from "lit";
import { describe, expect, it } from "vitest";
import { createTestChannel, drawPage } from "../../../testing/index.js";
import observe from "./observe.js";

describe("observe", () => {
  it("writes the channel's value in its place, a boolean as its word", () => {
    const selected = createTestChannel(false);

    const page = drawPage(html`<p>${observe(selected)}</p>`);

    expect(page.querySelector("p")?.textContent).toBe("false");
  });

  it("writes what select reads, in an attribute as in a text", () => {
    const selected = createTestChannel(true);

    const page = drawPage(
      html`<p data-on=${observe(selected, String)}>${observe(selected, (on) => (on ? "yes" : "no"))}</p>`,
    );

    expect(page.querySelector("p")?.outerHTML).toContain('data-on="true"');
    expect(page.querySelector("p")?.textContent).toBe("yes");
  });

  it("follows the channel in its one place, and updates no element", () => {
    const selected = createTestChannel(false);
    let draws = 0;
    class Counting extends LitElement {
      protected override render() {
        draws += 1;
        return html`<p>${observe(selected, (on) => (on ? "yes" : "no"))}</p>`;
      }
    }
    customElements.define("test-observe-counting", Counting);
    const page = drawPage(
      html`<test-observe-counting></test-observe-counting>`,
    );
    const element = page.querySelector("test-observe-counting");

    selected.set(true);

    expect(element?.shadowRoot?.querySelector("p")?.textContent).toBe("yes");
    expect(draws).toBe(1);
  });

  it("stops following once its place leaves the page, and catches up when it is back", () => {
    const selected = createTestChannel("a");
    const page = drawPage(html`<p>${observe(selected)}</p>`);
    const paragraph = page.querySelector("p");

    render(html``, page);
    selected.set("b");
    expect(paragraph?.textContent).toBe("a");

    render(html`<p>${observe(selected)}</p>`, page);
    expect(page.querySelector("p")?.textContent).toBe("b");
  });
});
