import { describe, expect, it } from "vitest";
import interceptSubmit from "./interceptSubmit.js";

describe("interceptSubmit", () => {
  it("cancels the submission", () => {
    const event = new Event("submit", { cancelable: true });

    interceptSubmit(event);

    expect(event.defaultPrevented).toBe(true);
  });
});
