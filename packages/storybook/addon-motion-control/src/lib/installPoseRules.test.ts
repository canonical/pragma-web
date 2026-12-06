import { afterEach, describe, expect, it } from "vitest";
import { POSE_RULES, POSE_RULES_MARK, POSED_CLASS } from "../constants.js";
import installPoseRules from "./installPoseRules.js";

const findSheets = () =>
  document.head.querySelectorAll(`style[${POSE_RULES_MARK}]`);

afterEach(() => {
  for (const sheet of findSheets()) sheet.remove();
});

describe("installPoseRules", () => {
  it("gives the page the rules of a posed scene", () => {
    installPoseRules(document);
    expect(findSheets()).toHaveLength(1);
    expect(findSheets().item(0).textContent).toBe(POSE_RULES);
  });
  it("leaves a page that has them as it is", () => {
    installPoseRules(document);
    installPoseRules(document);
    expect(findSheets()).toHaveLength(1);
  });
  it("stops what moves by itself, hides the symbols and shows the frame at full strength, under the class alone", () => {
    for (const rule of POSE_RULES.split("\n")) {
      expect(rule.startsWith(`.${POSED_CLASS}`)).toBe(true);
    }
    expect(POSE_RULES).toContain("transition:none!important");
    expect(POSE_RULES).toContain("animation-duration:0s!important");
    expect(POSE_RULES).toContain("caret-color:transparent!important");
    expect(POSE_RULES).toContain(".mo-layer{visibility:hidden!important}");
    expect(POSE_RULES).toContain(
      ".mo-screen>[data-frame]{opacity:1!important}",
    );
  });
});
