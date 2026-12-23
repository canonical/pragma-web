import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  createQuickFilterProvider,
  QuickFilterHost,
} from "../../../../../../../../../../../testing/index.js";
import DataViews from "../../../../../../../Provider.js";
import PanelForm from "./PanelForm.js";

/** The server's markup of one field's panel form over a provider. */
const renderForm = (href: string | null, field = "status"): string => {
  const provider = createQuickFilterProvider(
    href === null
      ? { query: "status=ready&q=web" }
      : { navigation: createRecordingNavigation({ href }).navigation },
  );
  return renderToString(
    <DataViews provider={provider}>
      <QuickFilterHost fields={[{ field, arrangement: "button" }]}>
        {(filter) =>
          filter.arrangement === "button" && (
            <PanelForm
              key={filter.field}
              hidden={filter.hidden}
              hasHref={href !== null}
            >
              <input type="checkbox" name="status" value="deployed" />
            </PanelForm>
          )
        }
      </QuickFilterHost>
    </DataViews>,
  );
};

/** Each hidden field's name and value, in order. */
const readHidden = (html: string): string[] =>
  [
    ...html.matchAll(/<input type="hidden" name="([^"]*)" value="([^"]*)"/g),
  ].map(([, name, value]) => `${name}=${value}`);

describe("PanelForm SSR", () => {
  it("renders a GET form whose hidden fields carry every other clause and the search, with Apply", () => {
    const html = renderForm(
      "/hosts?status=ready&memory__gte=1024&memory__gte__1=2048&q=web",
    );
    expect(html).toMatch(/<form [^>]*method="get"/);
    const hidden = readHidden(html);
    expect(hidden).toEqual(
      expect.arrayContaining([
        "memory__gte=1024",
        "memory__gte__1=2048",
        "q=web",
      ]),
    );
    expect(hidden.some((pair) => pair.startsWith("status"))).toBe(false);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>.*Apply/);
  });

  it("keeps a clause of the field the panel has no control for", () => {
    const html = renderForm("/hosts?status=ready&status__isNone=broken&q=web");
    const hidden = readHidden(html);
    expect(hidden).toContain("status__isNone=broken");
    expect(hidden).not.toContain("status=ready");
    expect(hidden).toContain("q=web");
  });

  it("keeps a further bound at its own place, apart from its control's name", () => {
    const hidden = readHidden(
      renderForm("/hosts?memory__gte=1024&memory__gte__1=2048&q=web", "memory"),
    );
    expect(hidden).toContain("memory__gte__1=2048");
    expect(hidden.some((pair) => pair.startsWith("memory__gte="))).toBe(false);
    expect(hidden).toContain("q=web");
  });

  it("renders the controls alone in memory, with no form", () => {
    const html = renderForm(null);
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<button");
    expect(html).toContain('type="checkbox"');
  });
});
