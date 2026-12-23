// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import createAnnouncementReader from "./createAnnouncementReader.js";

/** An announcer that stands empty on the page, and what reads it. */
const standRegion = (attributes: string) => {
  const container = attachMarkup(
    `<div class="ds data-views-announcer" ${attributes}></div>`,
  );
  const region = container.querySelector("div");
  if (region === null) throw new Error("expected a region");
  const read = createAnnouncementReader(container);
  read();
  return { container, region, read };
};

describe("createAnnouncementReader", () => {
  it("reads each line added to a region once, the same words twice", () => {
    const { region, read } = standRegion('aria-live="polite"');
    region.innerHTML = "<p>Sorted.</p>";
    expect(read()).toEqual(["Sorted."]);
    expect(read()).toEqual([]);
    region.insertAdjacentHTML("beforeend", "<p>Sorted.</p>");
    expect(read()).toEqual(["Sorted."]);
  });

  it("reads a line that changes in place, unless only additions are relevant", () => {
    const readChange = (attributes: string): readonly string[] => {
      const { region, read } = standRegion(attributes);
      region.innerHTML = "<p>Choose a field</p>";
      read();
      region.querySelector("p")?.replaceChildren("Choose an operator");
      return read();
    };
    expect(readChange('role="status"')).toEqual(["Choose an operator"]);
    expect(readChange('aria-live="polite"')).toEqual(["Choose an operator"]);
    expect(readChange('aria-live="polite" aria-relevant="additions"')).toEqual(
      [],
    );
  });

  it("reads the text a region holds itself", () => {
    const { region, read } = standRegion('role="status"');
    region.textContent = "Sorted.";
    expect(read()).toEqual(["Sorted."]);
  });

  it("reads nothing that arrives together with its region", () => {
    const { container, region, read } = standRegion('aria-live="polite"');
    const late = region.cloneNode();
    if (!(late instanceof HTMLElement)) throw new Error("expected a region");
    late.innerHTML = "<p>Sorted.</p>";
    container.append(late);
    expect(read()).toEqual([]);
    late.insertAdjacentHTML("beforeend", "<p>Filtered.</p>");
    expect(read()).toEqual(["Filtered."]);
  });

  it("reads nothing where the region is not live, or not on the page", () => {
    for (const attributes of ["", 'aria-live="polite" hidden']) {
      const { region, read } = standRegion(attributes);
      region.innerHTML = "<p>Sorted.</p>";
      expect(read()).toEqual([]);
    }
  });
});
