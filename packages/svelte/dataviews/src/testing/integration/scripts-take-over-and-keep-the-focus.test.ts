// @vitest-environment jsdom
import { createDataViewsProvider } from "@canonical/dataviews-core";
import {
  createMachineSource,
  createRecordingNavigation,
  machineCollection,
  type ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import { afterEach, describe, expect, it } from "vitest";
import { mountScenario, type ScenarioSetup } from "../../../testing/index.js";

// jsdom leaves the focus on a control a stylesheet hides: each case asserts
// where the focus is, never that it left.
describe("scripts take over and keep the focus", () => {
  let driver: ScenarioDriver | null = null;
  afterEach(() => {
    driver?.dispose();
    driver = null;
  });

  /** A provider over an address, which can say a page and a filter. */
  const createAddressed = (params: string): ScenarioSetup["provider"] =>
    createDataViewsProvider({
      collection: machineCollection,
      source: createMachineSource(),
      navigation: createRecordingNavigation({ href: "/machines", params })
        .navigation,
    }) as object as ScenarioSetup["provider"];

  /** A server's page of the parts, over an address, before scripts run. */
  const serve = async (
    provider: ScenarioSetup["provider"],
    parts: ScenarioSetup["parts"],
  ): Promise<ScenarioDriver> => {
    driver = await mountScenario({
      provider,
      parts,
      messages: {},
      scripts: false,
    });
    return driver;
  };

  describe.each(["the root's provider", "a provider of its own"])(
    "in a pagination over %s",
    (whose) => {
      it.each([
        {
          name: "hands the focus on 'Apply page size' to the size select",
          from: { role: "button", name: "Apply page size" },
          to: { role: "combobox", name: "Machines per page" },
        },
        {
          name: "hands the focus on 'Go to page' to the page select",
          from: { role: "button", name: "Go to page" },
          to: { role: "combobox", name: "Page" },
        },
        {
          name: "leaves the focus on a link, which stays",
          from: { role: "link", name: "Next page" },
          to: { role: "link", name: "Next page" },
        },
      ])("$name", async ({ from, to }) => {
        const provider = createAddressed("page=2&size=2");
        const page = await serve(provider, [
          {
            part: "Pagination",
            sizes: [2, 5],
            ...(whose === "the root's provider" ? {} : { provider }),
          },
        ]);
        page.focus(from);
        expect(page.readFocus()).toMatchObject(from);

        page.hydrate();

        expect(page.readFocus()).toMatchObject(to);
      });
    },
  );
});
