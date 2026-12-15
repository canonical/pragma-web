import { expect, it } from "vitest";
import { Menu } from "./index.js";

it("registers the menu via the public barrel", () =>
  expect(customElements.get("desk-menu")).toBe(Menu));
