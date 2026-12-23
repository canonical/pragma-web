import { describe, expect, it } from "vitest";
import createStandInPage from "./createStandInPage.js";
import listControls from "./listControls.js";

const { driver } = createStandInPage({
  controls: [
    { role: "cell", name: "4" },
    { role: "cell", name: "4", busy: true },
    { role: "cell", name: "48" },
    { role: "option", name: "ready, 1" },
    { role: "option", name: "ready to go" },
  ],
});

describe("listControls", () => {
  it("lists every control of the name, in the states said", () => {
    expect(listControls(driver, ["cell", "4"])).toHaveLength(2);
    expect(listControls(driver, ["cell", "4", { busy: true }])).toHaveLength(1);
    expect(listControls(driver, ["cell", null])).toHaveLength(3);
  });

  it("lists by the start of the name where no whole one is there", () => {
    expect(listControls(driver, ["option", "ready"])).toHaveLength(2);
    expect(listControls(driver, ["cell", ""])).toEqual([]);
  });
});
