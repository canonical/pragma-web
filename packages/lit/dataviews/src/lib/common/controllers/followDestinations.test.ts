import { createMemoryNavigation } from "@canonical/dataviews-core";
import { html, LitElement } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import followDestinations from "./followDestinations.js";

const navigation = createMemoryNavigation();
const provider = createStoryProvider({ navigation });

class Following extends LitElement {
  drawings = 0;

  constructor() {
    super();
    followDestinations(this, () => provider);
  }

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    this.drawings += 1;
    return html``;
  }
}
customElements.define("test-following-destinations", Following);

describe("followDestinations", () => {
  it("draws its host again when another parameter of the address moves", () => {
    const page = drawPage(
      html`<test-following-destinations></test-following-destinations>`,
    );
    const host = page.querySelector<Following>("test-following-destinations");
    expect(host?.drawings).toBe(1);

    const params = navigation.read();
    params.set("tab", "two");
    navigation.navigate(params, { history: "replace", keepsQuery: true });
    flushUpdates(page);

    expect(host?.drawings).toBe(2);
  });
});
