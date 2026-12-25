// @vitest-environment jsdom
import {
  createRecordingNavigation,
  installFakeClock,
  installPopoverStandIn,
  type ScenarioDriver,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createFixtureProvider,
  mountScenario,
  type ScenarioSetup,
} from "../../../testing/index.js";

/** Widths either side of the one the chips give way at, 600px. */
const WIDE = 800;
const NARROW = 400;
/** How wide each chip stands in the list, its gap included. */
const CHIP_PX = 100;

describe("the query bar redraws a frame after its size is reported", () => {
  /** How wide the chips' list is, since jsdom lays nothing out. */
  let listWidth = WIDE;
  let driver: ScenarioDriver;
  let hasLeft = false;
  let uninstallPopovers: () => void;

  /** A page of one bar that holds two chips. */
  const draw = () => {
    const provider = createFixtureProvider(
      createRecordingNavigation({
        params: "status=failed&cores__gte=2",
      }).navigation,
    );
    return mountScenario({
      provider: provider as unknown as ScenarioSetup["provider"],
      parts: [{ part: "QueryBar" }],
      messages: {},
      scripts: true,
    });
  };

  beforeEach(async () => {
    installFakeClock("every");
    standInDialogs();
    uninstallPopovers = installPopoverStandIn();
    listWidth = WIDE;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function readBox(this: Element) {
        if (this.getAttribute("role") === "list") {
          return new DOMRect(0, 0, listWidth, 20);
        }
        const at = [...(this.parentElement?.children ?? [])].indexOf(this);
        return new DOMRect(at * CHIP_PX, 0, CHIP_PX, 20);
      },
    );
    driver = await draw();
    await driver.settle();
  });
  afterEach(() => {
    if (!hasLeft) driver.dispose();
    hasLeft = false;
    uninstallPopovers();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  /** What the field says of the chips it hides, none without a word. */
  const readHidden = () =>
    document.querySelector(".hidden-count")?.textContent ?? null;
  const countChips = () => document.querySelectorAll(".ds.query-chip").length;

  it("hides its chips, and shows them again, with the frame after the report", async () => {
    expect(countChips()).toBe(2);

    driver.resize(NARROW);
    expect(countChips()).toBe(2);
    await driver.settle();
    expect(countChips()).toBe(0);

    driver.resize(WIDE);
    expect(countChips()).toBe(0);
    await driver.settle();
    expect(countChips()).toBe(2);
  });

  it("takes its narrow form as it is first drawn, with no frame of the wide one", async () => {
    driver.dispose();
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(NARROW);

    driver = await draw();

    expect(countChips()).toBe(0);
  });

  it("counts the chips it clips with the frame after the report", async () => {
    expect(readHidden()).toBeNull();
    listWidth = CHIP_PX;

    driver.resize(WIDE);
    expect(readHidden()).toBeNull();
    await driver.settle();
    expect(readHidden()).toBe("+1 more");
  });

  it("keeps the count it measured itself over a report made before", async () => {
    listWidth = 0;
    driver.resize(WIDE);
    listWidth = CHIP_PX;

    // Focus moving within the field measures at once.
    driver.focus({ role: "combobox", name: null });
    expect(readHidden()).toBe("+1 more");
    await driver.settle();
    expect(readHidden()).toBe("+1 more");
  });

  it("asks nothing more of a page it has left", async () => {
    const atRest = vi.getTimerCount();
    listWidth = CHIP_PX;
    driver.resize(NARROW);
    expect(vi.getTimerCount()).toBeGreaterThan(atRest);

    driver.dispose();
    hasLeft = true;

    expect(vi.getTimerCount()).toBe(0);
  });
});
