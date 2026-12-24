// @vitest-environment jsdom
import { createRequestNavigation } from "@canonical/dataviews-core";
import axe from "axe-core";
import { flushSync, hydrate, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import {
  createFixtureProvider,
  loadServerPage,
  MachinesPage,
  readDrawing,
} from "../../../testing/index.js";

/** A provider over an address, which can say a page and an ordering. */
const createAddressed = () =>
  createFixtureProvider(
    createRequestNavigation({
      url: "https://example.test/machines?page=1&size=5",
    }),
  );

/** jsdom lays nothing out, so contrast is left to a browser. */
const RULES: axe.RunOptions = {
  runOnly: {
    type: "tag",
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
  },
  rules: { "color-contrast": { enabled: false } },
};

/** The rules a page breaks, each with the elements that break it. */
const listViolations = async (element: Element) =>
  (await axe.run(element, RULES)).violations.map((violation) => ({
    rule: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));

describe("the server and the first drawing agree", () => {
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount> | null = null;
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
    container.replaceChildren();
  });

  it("draws the server's page afresh, and hydrates it keeping every row", async () => {
    const provider = createAddressed();
    const render = await loadServerPage("renderMachinesPage");
    container.innerHTML = render({ provider });
    const served = readDrawing(container);
    const servedRows = [...container.querySelectorAll("tr")];
    expect(servedRows).toHaveLength(6);

    const apart = document.createElement("div");
    const afresh = mount(MachinesPage, { target: apart, props: { provider } });
    expect(readDrawing(apart)).toBe(served);
    unmount(afresh);

    page = hydrate(MachinesPage, { target: container, props: { provider } });
    expect(readDrawing(container)).toBe(served);
    flushSync();

    expect([...container.querySelectorAll("tr")]).toEqual(servedRows);
    // Scripts have taken over: the checkboxes work, and the sort is a button.
    expect(container.querySelector("tbody input")).toHaveProperty(
      "disabled",
      false,
    );
    expect(container.querySelector("thead .sort")?.localName).toBe("button");
  });

  it("draws links and GET forms on a server only where an address can say them", async () => {
    const render = await loadServerPage("renderMachinesPage");

    container.innerHTML = render({ provider: createAddressed() });
    expect(container.querySelector("thead a.sort")).not.toBeNull();
    expect(container.querySelectorAll('form[method="get"]')).toHaveLength(2);
    expect(container.querySelectorAll("select[name]")).toHaveLength(2);
    expect(container.querySelector("nav a.ds.page-control")).not.toBeNull();
    expect(container.querySelector("tbody input")).toHaveProperty(
      "disabled",
      true,
    );

    container.innerHTML = render({ provider: createFixtureProvider() });
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("form[method]")).toBeNull();
    expect(container.querySelector("select[name]")).toBeNull();
  });

  it("breaks no accessibility rule, before scripts run and after", async () => {
    const render = await loadServerPage("renderMachinesPage");
    container.innerHTML = render({ provider: createAddressed() });
    expect(await listViolations(container)).toEqual([]);
    container.replaceChildren();

    page = mount(MachinesPage, {
      target: container,
      props: { provider: createFixtureProvider() },
    });
    flushSync();
    expect(await listViolations(container)).toEqual([]);
  });
});
