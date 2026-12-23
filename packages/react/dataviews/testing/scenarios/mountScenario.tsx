import { format } from "node:util";
import {
  installResizeObserverStandIn,
  type Scenario,
  type ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import { act } from "@testing-library/react";
import {
  createElement,
  type FunctionComponent,
  type ReactElement,
} from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { vi } from "vitest";
import {
  DataTableSettingsMenu,
  DataViews,
  DataViewsActionBar,
  DataViewsFilters,
  DataViewsPagination,
  DataViewsQueryBar,
  DataViewsSavedViews,
  DataViewsSearch,
  DataViewsSortPanel,
  DataViewsTable,
} from "../../src/index.js";
import { COALESCE_DELAY_MS } from "../constants.js";
import createPageDriver from "./createPageDriver.js";
import installLayoutStandIn from "./installLayoutStandIn.js";

/** The page a scenario asks for. */
type Setup = Parameters<Parameters<Scenario["run"]>[0]>[0];

/** The part each scenario names, as React draws it. */
const PARTS = {
  ActionBar: DataViewsActionBar,
  Filters: DataViewsFilters,
  Pagination: DataViewsPagination,
  QueryBar: DataViewsQueryBar,
  SavedViews: DataViewsSavedViews,
  Search: DataViewsSearch,
  SortPanel: DataViewsSortPanel,
  Table: DataViewsTable,
};

/** Draw one part from its data, whose members are React's own props. */
const drawPart = (
  { part, actions, settings, ...props }: Setup["parts"][number],
  index: number,
): ReactElement => {
  const component = Object.entries(PARTS).find(([name]) => name === part)?.[1];
  if (component === undefined) throw new Error(`no part ${part} in React`);
  // The one place where data becomes the props of whichever part it names.
  return createElement(component as FunctionComponent<typeof props>, {
    ...props,
    key: index,
    ...(settings === true ? { settings: <DataTableSettingsMenu /> } : {}),
    ...(Array.isArray(actions)
      ? {
          children: actions.map((action) => (
            <button key={action} type="button">
              {action}
            </button>
          )),
        }
      : {}),
  });
};

/**
 * Mount a scenario's page in React, from the server's markup where no script
 * has run yet.
 *
 * @throws Where hydration finds a page other than the one it draws.
 * @note Impure: mounts into the document, and stands in for the platform's
 * `ResizeObserver` and its layout until the driver is disposed.
 */
export default function mountScenario({
  provider,
  parts,
  messages,
  scripts,
}: Setup): ScenarioDriver {
  const page = (
    <DataViews provider={provider} messages={messages}>
      {parts.map(drawPart)}
    </DataViews>
  );
  const observer = installResizeObserverStandIn();
  const removeLayout = installLayoutStandIn();
  const container = document.createElement("div");
  document.body.append(container);
  let root: Root | null = null;
  const dispose = (): void => {
    act(() => root?.unmount());
    container.remove();
    observer.uninstall();
    removeLayout();
  };
  try {
    if (scripts) {
      root = createRoot(container);
      act(() => root?.render(page));
    } else {
      container.innerHTML = renderToString(page);
    }
  } catch (error) {
    dispose();
    throw error;
  }
  return createPageDriver({
    container,
    flush: (work) => {
      act(() => {
        work();
      });
    },
    advance: async () => {
      await act(() => vi.advanceTimersByTimeAsync(COALESCE_DELAY_MS));
    },
    hydrate: () => {
      // React throws away a page whose text differs, and only logs an
      // attribute that does.
      const mismatches: unknown[] = [];
      const log = vi
        .spyOn(console, "error")
        .mockImplementation((...said) => mismatches.push(format(...said)));
      try {
        act(() => {
          root = hydrateRoot(container, page, {
            onRecoverableError: (error) => mismatches.push(error),
          });
        });
      } finally {
        log.mockRestore();
      }
      if (mismatches.length > 0) throw new Error(mismatches.join("\n"));
    },
    resize: (width) => {
      act(() => {
        for (const element of container.querySelectorAll("*")) {
          observer.resize(element, width);
        }
      });
    },
    dispose,
  });
}
