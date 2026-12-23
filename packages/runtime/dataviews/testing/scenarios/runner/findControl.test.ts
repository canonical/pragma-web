import { describe, expect, it } from "vitest";
import createStandInPage from "./createStandInPage.js";
import findControl from "./findControl.js";

const { driver } = createStandInPage({
  controls: [
    { role: "button", name: "Remove all" },
    { role: "button", name: "Remove", in: ["status, ascending"] },
    { role: "button", name: "Remove", in: ["cores, descending"] },
    { role: "option", name: "ready to go" },
    { role: "option", name: "64\u00a0GiB, 2" },
    { role: "option", name: "ready" },
    { role: "status", name: null },
  ],
});

describe("findControl", () => {
  it("finds the first control of the role with exactly the name", () => {
    expect(findControl(driver, ["button", "Remove"])).toHaveProperty("in", [
      "status, ascending",
    ]);
    expect(findControl(driver, ["button", "Rem"])).toBeUndefined();
  });

  it("finds the one in the states said", () => {
    expect(
      findControl(driver, ["button", "Remove", { in: "cores, descending" }]),
    ).toHaveProperty("in", ["cores, descending"]);
    expect(
      findControl(driver, ["button", "Remove", { in: "name, ascending" }]),
    ).toBeUndefined();
  });

  it("finds an option by the start of its name, a whole name first", () => {
    expect(findControl(driver, ["option", "ready"])?.name).toBe("ready");
    expect(findControl(driver, ["option", "64 GiB"])?.name).toBe(
      "64\u00a0GiB, 2",
    );
  });

  it("takes any name for a null one", () => {
    expect(findControl(driver, ["status", null])?.role).toBe("status");
    expect(findControl(driver, ["status", "Saved"])).toBeUndefined();
    expect(findControl(driver, ["grid", null])).toBeUndefined();
  });
});
