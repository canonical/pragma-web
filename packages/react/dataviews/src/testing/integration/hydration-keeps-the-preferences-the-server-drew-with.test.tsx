/**
 * A server that knows the viewer's column preferences, as from a cookie,
 * draws the table with them, and hands them over in the initial state: the
 * first client frame draws the same table, and it does not move as the
 * preferences are read. Without a persistor they are where the session
 * starts; with one, its first read replaces them.
 */

import {
  createArraySource,
  createDataViewsProvider,
  type InitialState,
  type Persistor,
} from "@canonical/dataviews-core";
import {
  createRecordingNavigation,
  createStandInPersistor,
  machines,
} from "@canonical/dataviews-core/testing";
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  buildFleet,
  MachineComposition,
  SERVER_RENDER_HREF,
} from "../../../testing/index.js";

/** What the viewer arranged: a wide name, cores first, the status hidden. */
const PREFERENCES = {
  "table.t.order": ["cores", "name", "status"],
  "table.t.hidden": ["status"],
  "table.t.width.name": 320,
};

/** One side's provider over the request's URL. */
const createSide = (initialState: InitialState, persistor?: Persistor) =>
  createDataViewsProvider({
    collection: machines,
    source: createArraySource({
      rows: buildFleet(130),
      collection: machines,
      searchFields: ["name"],
    }),
    navigation: createRecordingNavigation({ href: SERVER_RENDER_HREF })
      .navigation,
    initialState,
    ...(persistor === undefined ? {} : { persistor }),
  });

/** The columns a table draws, in order, and the width of the name's. */
const readTable = (container: HTMLElement) => ({
  columns: [...container.querySelectorAll("th")].map(({ textContent }) =>
    /^(?:Name|Status|Cores)/.exec(textContent)?.at(0),
  ),
  // The tracks once the browser has measured them differ for a flexible
  // column, never for one the viewer sized.
  nameTrack: container
    .querySelector("table")
    ?.style.getPropertyValue("--data-table-columns")
    .split(" ")
    .at(-1),
});

describe("hydrating a server render drawn with the viewer's preferences", () => {
  it.each([
    ["the session's memory", () => undefined],
    [
      "a persistor holding the same",
      () =>
        createStandInPersistor({ readPresentation: async () => PREFERENCES }),
    ],
  ])(
    "draws the same table over %s, and it never moves",
    async (_over, createPersistor) => {
      const errors = vi.spyOn(console, "error");
      onTestFinished(() => {
        errors.mockRestore();
      });
      const initialState: InitialState = { preferences: PREFERENCES };
      const server = createSide(initialState);
      const container = document.createElement("div");
      container.innerHTML = renderToString(
        <MachineComposition provider={server} />,
      );
      document.body.append(container);
      onTestFinished(() => {
        container.remove();
      });
      const drawn = readTable(container);
      expect(drawn).toEqual({ columns: ["Cores", "Name"], nameTrack: "320px" });

      const client = createSide(
        JSON.parse(JSON.stringify(initialState)),
        createPersistor(),
      );
      const published = vi.fn();
      onTestFinished(client.store.preferences.state.subscribe(published));
      const recoverable = vi.fn();
      const root = await act(async () =>
        hydrateRoot(container, <MachineComposition provider={client} />, {
          onRecoverableError: recoverable,
        }),
      );
      onTestFinished(() => {
        act(() => {
          root.unmount();
        });
      });

      expect(recoverable).not.toHaveBeenCalled();
      expect(errors).not.toHaveBeenCalled();
      expect(readTable(container)).toEqual(drawn);
      expect(published).not.toHaveBeenCalled();
    },
  );

  it("gives way to what the persistor holds once it is read", async () => {
    const client = createSide(
      { preferences: PREFERENCES },
      createStandInPersistor({
        readPresentation: async () => ({ "table.t.hidden": ["cores"] }),
      }),
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <MachineComposition provider={client} />,
    );
    document.body.append(container);
    const root = await act(async () =>
      hydrateRoot(container, <MachineComposition provider={client} />),
    );
    onTestFinished(() => {
      act(() => {
        root.unmount();
      });
      container.remove();
    });
    expect(readTable(container).columns).toEqual(["Name", "Status"]);
  });
});
