import { describe, expect, it } from "vitest";
import createStandInPage from "./createStandInPage.js";

describe("createStandInPage", () => {
  it("shows nothing by default", async () => {
    const { driver, calls } = createStandInPage();
    expect(driver.list("button")).toEqual([]);
    expect(driver.readFocus()).toBeNull();
    expect(driver.readText()).toBe("");
    expect(driver.readAnnouncements()).toEqual([]);
    await driver.settle();
    expect(calls).toEqual([]);
  });

  it("lists the controls of a role, and records each act", () => {
    const save = { role: "button", name: "Save" };
    const { driver, calls } = createStandInPage({
      controls: [save, { role: "link", name: "Next" }],
    });
    expect(driver.list("button")).toEqual([save]);
    driver.press(save);
    driver.leave();
    expect(calls).toEqual([["press", save], ["leave"]]);
  });
});
