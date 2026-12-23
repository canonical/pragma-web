/**
 * Under memory on both sides, the client seeds its adapter with the query
 * the server stood on, and its first frame draws what the server drew: no
 * recoverable error, nothing on the console, the same rows, and the same
 * inert controls.
 */

import {
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
  type InitialState,
} from "@canonical/dataviews-core";
import { machines } from "@canonical/dataviews-core/testing";
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  buildFleet,
  MachineComposition,
  SERVER_RENDER_HREF,
} from "../../../testing/index.js";

/** The machine names a node's text carries, in document order. */
const listHostNames = (node: Node): readonly string[] =>
  node.textContent?.match(/host-\d{3}/g) ?? [];

describe("the first client frame under memory", () => {
  it("draws on the first client frame what the server drew under memory", async () => {
    const spies = (["error", "warn", "info", "log"] as const).map((method) =>
      vi.spyOn(console, method),
    );
    onTestFinished(() => {
      for (const spy of spies) {
        spy.mockRestore();
      }
    });
    const fleet = buildFleet(130);
    const build = (params: string, initialState: InitialState) =>
      createDataViewsProvider({
        collection: machines,
        source: createArraySource({
          rows: fleet,
          collection: machines,
          searchFields: ["name"],
        }),
        navigation: createMemoryNavigation({ params }),
        initialState,
      });

    const initialState: InitialState = { query: "" };
    const server = build(
      new URL(SERVER_RENDER_HREF, "https://example.test").search,
      initialState,
    );
    server.refresh();
    const markup = renderToString(<MachineComposition provider={server} />);
    const handoff: {
      readonly initialState: InitialState;
      readonly query: InitialState;
    } = JSON.parse(
      JSON.stringify({ initialState, query: server.store.readSnapshot() }),
    );

    const container = document.createElement("div");
    container.innerHTML = markup;
    document.body.append(container);
    onTestFinished(() => {
      container.remove();
    });
    const drawn = listHostNames(container);
    expect(drawn).toHaveLength(37);

    const client = build(handoff.query.query ?? "", handoff.initialState);
    client.refresh();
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
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
    expect(listHostNames(container)).toEqual(drawn);
    expect(container.querySelector("a[href]")).toBeNull();
    expect(container.querySelector("[name]")).toBeNull();
    expect(client.store.query.state.get().window.page).toBe(2);
  });
});
