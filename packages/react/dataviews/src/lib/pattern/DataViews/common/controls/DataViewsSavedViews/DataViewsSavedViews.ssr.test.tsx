/**
 * Views live in the browser's storage, which a server cannot read: the
 * server renders the control as unavailable without JavaScript, and reads
 * nothing from the store.
 */

import type { Persistor, ViewStore } from "@canonical/dataviews-core";
import {
  createStandInPersistor,
  createStandInViewStore,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { createMachineProvider } from "../../../../../../../testing/index.js";
import DataViews from "../../../Provider.js";
import DataViewsSavedViews from "./DataViewsSavedViews.js";

describe("DataViewsSavedViews SSR", () => {
  it("renders only the no-script notice, and never reads the store", () => {
    const errors = vi.spyOn(console, "error");
    onTestFinished(() => {
      errors.mockRestore();
    });
    const list = vi.fn<ViewStore["list"]>();
    const subscribe = vi.fn<ViewStore["subscribe"]>();
    const readPresentation = vi.fn<Persistor["readPresentation"]>();
    const heard = vi.fn<Persistor["subscribe"]>();
    const { provider, source } = createMachineProvider({
      views: createStandInViewStore({ list, subscribe }),
      persistor: createStandInPersistor({
        readPresentation,
        subscribe: heard,
      }),
    });
    const html = renderToString(
      <DataViews provider={provider}>
        <DataViewsSavedViews />
      </DataViews>,
    );
    // The notice, then the root's announcer region, empty, which is the
    // root's and says nothing on a server.
    expect(html).toBe(
      '<fieldset aria-label="Saved views" class="ds data-views-saved-views"><noscript><p class="unavailable">Saved views need JavaScript. A link to a query still works.</p></noscript></fieldset><div class="ds data-views-announcer" aria-live="polite" aria-relevant="additions"></div>',
    );
    expect(list).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
    // Nor the presentation's store: the arrangement stays the declared one.
    expect(readPresentation).not.toHaveBeenCalled();
    expect(heard).not.toHaveBeenCalled();
    // Nor did the server render observe the provider: the source never ran.
    expect(source.calls).toHaveLength(0);
    expect(errors).not.toHaveBeenCalled();
  });
});
