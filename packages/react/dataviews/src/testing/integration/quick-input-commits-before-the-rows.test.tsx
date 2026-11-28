/**
 * Quick input commits before the rows it replaces. One keystroke both edits
 * an input and asks for a new page: the commit that shows the new text
 * renders no cell and says the table is busy, and a later commit draws the
 * new rows and is not busy. While the old rows are still drawn, they take
 * no command: a click on one's checkbox selects nothing, and select-all acts
 * on no row the model has dropped. A change of columns over the same rows
 * draws at once, and so does a virtualized table, whose range bounds it.
 * Measured by counting cell renders per commit, not by time.
 */

import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  Profiler,
  type ReactElement,
  Suspense,
  startTransition,
  use,
  useState,
} from "react";
import { afterEach, describe, expect, it, onTestFinished } from "vitest";
import {
  buildFleet,
  Contained,
  createProfile,
  installResizeObserverStandIn,
  leaveAct,
  machines,
} from "../../../testing/index.js";
import { DataTable, type DataTableColumn } from "../../lib/index.js";
import { virtualizeRows } from "../../lib/virtualization/index.js";

/** A provider over 400 machines, searched for the first hundred. */
const createFleetProvider = () => {
  const provider = createDataViewsProvider({
    collection: machines,
    source: createArraySource({
      rows: buildFleet(400),
      collection: machines,
      searchFields: ["name"],
    }),
  });
  provider.setSearch("host-0");
  return provider;
};

/** Type into the quick input the way a person does. */
const type = (text: string): void => {
  fireEvent.change(screen.getByRole("textbox", { name: "Quick" }), {
    target: { value: text },
  });
};

/** Type into the quick input as the browser does, outside act. */
const typeNatively = (text: string): void => {
  const input = screen.getByRole<HTMLInputElement>("textbox", {
    name: "Quick",
  });
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

describe("quick input over a large table", () => {
  afterEach(cleanup);

  it.fails("commits the input first, then draws the rows", () => {
    const provider = createFleetProvider();
    const { countCell, commits, record } = createProfile("Machines", "Quick");
    const columns: readonly DataTableColumn[] = [
      { id: "name", header: "Name", cell: countCell },
    ];
    const Quick = (): ReactElement => {
      const [text, setText] = useState("host-0");
      return (
        <>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              provider.setSearch(event.target.value);
            }}
          />
          <DataTable provider={provider} columns={columns} label="Machines" />
        </>
      );
    };
    render(
      <Profiler id="quick" onRender={record}>
        <Quick />
      </Profiler>,
    );
    expect(commits.at(-1)?.first).toBe("host-001");
    commits.length = 0;

    type("host-1");

    const typed = commits.findIndex((commit) => commit.text === "host-1");
    expect(commits.at(typed)).toMatchObject({
      text: "host-1",
      cells: 0,
      busy: "true",
      first: "host-001",
    });
    const drawn = commits.findIndex((commit) => commit.first === "host-100");
    expect(drawn).toBeGreaterThan(typed);
    expect(commits.at(drawn)).toMatchObject({ cells: 50, busy: "false" });
  });

  it.fails("takes no command from the rows it still draws", async () => {
    const provider = createFleetProvider();
    const columns: readonly DataTableColumn[] = [
      { id: "name", header: "Name" },
    ];
    const Quick = (): ReactElement => {
      const [text, setText] = useState("host-0");
      return (
        <>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              provider.setSearch(event.target.value);
            }}
          />
          <DataTable
            provider={provider}
            columns={columns}
            label="Machines"
            selectable
            getRowLabel={(row) => row.name}
          />
        </>
      );
    };
    render(<Quick />);
    leaveAct();
    typeNatively("host-1");
    const table = screen.getByRole("table", { name: "Machines" });
    expect(table).toHaveAttribute("aria-busy", "true");
    screen.getByRole("checkbox", { name: "Select host-001" }).click();
    screen.getByRole("checkbox", { name: "Select all displayed rows" }).click();
    expect(provider.selection.state.get().ids.size).toBe(0);
    await waitFor(() => {
      expect(table).toHaveAttribute("aria-busy", "false");
    });
    expect(
      screen.getByRole("checkbox", { name: "Select host-100" }),
    ).not.toBeChecked();
    expect(provider.selection.state.get().ids.size).toBe(0);
  });

  it.fails("takes no command from a row that left and came back while still drawn", async () => {
    const provider = createFleetProvider();
    const columns: readonly DataTableColumn[] = [
      { id: "name", header: "Name" },
    ];
    const Quick = (): ReactElement => {
      const [text, setText] = useState("host-0");
      return (
        <>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              provider.setSearch(event.target.value);
            }}
          />
          <DataTable
            provider={provider}
            columns={columns}
            label="Machines"
            selectable
            getRowLabel={(row) => row.name}
          />
        </>
      );
    };
    render(<Quick />);
    leaveAct();
    // Away and back before either draw: the rows on screen are the first
    // ones, whose channels the registry has since replaced.
    typeNatively("host-1");
    typeNatively("host-0");
    screen.getByRole("checkbox", { name: "Select host-001" }).click();
    screen.getByRole("checkbox", { name: "Select all displayed rows" }).click();
    expect(provider.selection.state.get().ids.size).toBe(0);
    await waitFor(() => {
      expect(screen.getByRole("table", { name: "Machines" })).toHaveAttribute(
        "aria-busy",
        "false",
      );
    });
    expect(provider.selection.state.get().ids.size).toBe(0);
  });

  it("draws the new rows after a host draw and then a keystroke, before either commits its rows", async () => {
    const provider = createFleetProvider();
    const columns: readonly DataTableColumn[] = [
      { id: "name", header: "Name" },
    ];
    const Quick = (): ReactElement => {
      const [text, setText] = useState("host-0");
      const [draws, setDraws] = useState(0);
      return (
        <>
          <button
            type="button"
            onClick={() => {
              setDraws(draws + 1);
            }}
          >
            Draw again
          </button>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              provider.setSearch(event.target.value);
            }}
          />
          <DataTable
            provider={provider}
            columns={columns}
            label="Machines"
            selectable
            // Inline, so every draw of the host hands the table a new one.
            getRowLabel={(row) => row.name}
          />
        </>
      );
    };
    render(
      <Contained>
        <Quick />
      </Contained>,
    );
    leaveAct();
    screen.getByRole("button", { name: "Draw again" }).click();
    // A click commits in a microtask; the keystroke comes after it.
    await Promise.resolve();
    typeNatively("host-1");
    await waitFor(() => {
      expect(screen.getByRole("table", { name: "Machines" })).toHaveAttribute(
        "aria-busy",
        "false",
      );
    });
    expect(
      screen.getByRole("table").querySelector("tbody tr")?.textContent,
    ).toContain("host-100");
  });

  it("draws the new rows after virtualization starts and ends, before either commits its rows", async () => {
    const observers = installResizeObserverStandIn();
    onTestFinished(observers.uninstall);
    const provider = createFleetProvider();
    const columns: readonly DataTableColumn[] = [
      { id: "name", header: "Name" },
    ];
    const virtualization = virtualizeRows({ estimatedRowHeight: 32 });
    const Quick = (): ReactElement => {
      const [text, setText] = useState("host-0");
      return (
        <>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              provider.setSearch(event.target.value);
            }}
          />
          <DataTable
            provider={provider}
            columns={columns}
            label="Machines"
            {...(text === "host-1" ? { virtualization } : {})}
          />
        </>
      );
    };
    render(
      <Contained>
        <Quick />
      </Contained>,
    );
    leaveAct();
    typeNatively("host-1");
    typeNatively("host-2");
    await waitFor(() => {
      expect(screen.getByRole("table", { name: "Machines" })).toHaveAttribute(
        "aria-busy",
        "false",
      );
    });
    expect(
      screen.getByRole("table").querySelector("tbody tr")?.textContent,
    ).toBe("host-200");
  });

  it("draws a change of columns and rows together under the new headers", () => {
    const provider = createFleetProvider();
    const name: DataTableColumn = { id: "name", header: "Name" };
    const status: DataTableColumn = { id: "status", header: "Status" };
    const Quick = (): ReactElement => {
      const [text, setText] = useState("host-0");
      return (
        <>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              provider.setSearch(event.target.value);
            }}
          />
          <DataTable
            provider={provider}
            columns={text === "host-0" ? [name] : [name, status]}
            label="Machines"
          />
        </>
      );
    };
    render(<Quick />);
    leaveAct();
    typeNatively("host-1");
    // The commit that shows the new text: two headers over two cells a row.
    const table = screen.getByRole("table", { name: "Machines" });
    expect(table.querySelectorAll("th")).toHaveLength(2);
    expect(table.querySelector("tbody tr")?.children).toHaveLength(2);
  });

  it("takes a click on a drawn row while a transition that changes the columns pends", () => {
    const provider = createFleetProvider();
    const name: DataTableColumn = { id: "name", header: "Name" };
    const status: DataTableColumn = { id: "status", header: "Status" };
    const never = new Promise<never>(() => {});
    const Waits = (): null => use(never);
    let showStatus: () => void = () => {};
    const Host = (): ReactElement => {
      const [wide, setWide] = useState(false);
      showStatus = () => {
        startTransition(() => {
          setWide(true);
        });
      };
      return (
        <>
          <DataTable
            provider={provider}
            columns={wide ? [name, status] : [name]}
            label="Machines"
            selectable
            getRowLabel={(row) => row.name}
          />
          {wide ? <Waits /> : null}
        </>
      );
    };
    render(
      <Suspense fallback="Loading">
        <Host />
      </Suspense>,
    );
    act(() => {
      showStatus();
    });
    // The transition waits on its sibling, so the drawn rows stay.
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select host-001" }));
    expect([...provider.selection.state.get().ids]).toEqual(["m-001"]);
  });

  it("draws a change of columns over the same rows at once", () => {
    const provider = createFleetProvider();
    const { countCell, commits, record } = createProfile("Machines", "Quick");
    const name: DataTableColumn = {
      id: "name",
      header: "Name",
      cell: countCell,
    };
    const status: DataTableColumn = { id: "status", header: "Status" };
    const Quick = (): ReactElement => {
      const [text, setText] = useState("");
      return (
        <>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          <DataTable
            provider={provider}
            columns={text === "" ? [name] : [name, status]}
            label="Machines"
          />
        </>
      );
    };
    render(
      <Profiler id="columns" onRender={record}>
        <Quick />
      </Profiler>,
    );
    commits.length = 0;

    type("s");

    const typed = commits.find((commit) => commit.text === "s");
    // The header and the body change columns in the one commit.
    expect(typed).toMatchObject({
      headers: ["Name", "Status"],
      rowCells: 2,
      busy: "false",
      first: expect.stringContaining("host-001"),
    });
  });

  it("draws the new rows when virtualization ends as the rows change", () => {
    const observers = installResizeObserverStandIn();
    onTestFinished(observers.uninstall);
    const provider = createFleetProvider();
    const { countCell, commits, record } = createProfile("Machines", "Quick");
    const columns: readonly DataTableColumn[] = [
      { id: "name", header: "Name", cell: countCell },
    ];
    const virtualization = virtualizeRows({ estimatedRowHeight: 32 });
    const Quick = (): ReactElement => {
      const [text, setText] = useState("host-0");
      return (
        <>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              provider.setSearch(event.target.value);
            }}
          />
          <DataTable
            provider={provider}
            columns={columns}
            label="Machines"
            {...(text === "host-0" ? { virtualization } : {})}
          />
        </>
      );
    };
    render(
      <Profiler id="unvirtualized" onRender={record}>
        <Quick />
      </Profiler>,
    );
    commits.length = 0;

    type("host-1");

    expect(commits.at(-1)).toMatchObject({ first: "host-100", busy: "false" });
  });

  it("draws a virtualized table's new rows in the commit that asks for them", () => {
    const observers = installResizeObserverStandIn();
    onTestFinished(observers.uninstall);
    const provider = createFleetProvider();
    const { countCell, commits, record } = createProfile("Machines", "Quick");
    const columns: readonly DataTableColumn[] = [
      { id: "name", header: "Name", cell: countCell },
    ];
    const virtualization = virtualizeRows({ estimatedRowHeight: 32 });
    const Quick = (): ReactElement => {
      const [text, setText] = useState("host-0");
      return (
        <>
          <input
            aria-label="Quick"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              provider.setSearch(event.target.value);
            }}
          />
          <DataTable
            provider={provider}
            columns={columns}
            label="Machines"
            virtualization={virtualization}
          />
        </>
      );
    };
    render(
      <Profiler id="virtual" onRender={record}>
        <Quick />
      </Profiler>,
    );
    expect(commits.at(-1)?.first).toBe("host-001");
    commits.length = 0;

    type("host-1");

    expect(commits.find((commit) => commit.text === "host-1")).toMatchObject({
      first: "host-100",
      busy: "false",
    });
  });
});
