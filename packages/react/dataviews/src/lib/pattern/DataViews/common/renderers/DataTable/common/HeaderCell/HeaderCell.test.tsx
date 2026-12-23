/**
 * One header cell, mounted on its own in a header row: the control it
 * renders before and after scripts, how it says the ordering in force, the
 * menu and the resize handle it offers, and where a refusal's reason goes.
 */

import {
  createColumnLayout,
  createGridInteraction,
} from "@canonical/dataviews-core/bindings";
import {
  createMachineProvider,
  installPopoverStandIn,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import {
  type HeaderCellCaseProps as CaseProps,
  openMenuFrom,
} from "../../../../../../../../../testing/index.js";
import HeaderCell from "./HeaderCell.js";
import type { HeaderCellProps } from "./types.js";

/** The name column's menu, as the core lists it. */
const MENU: NonNullable<HeaderCellProps["heading"]["menu"]> = {
  sort: [],
  column: [
    { id: "hide", label: "Hide column", disabled: false, change: "hide" },
  ],
};

/** What activating the name column's heading asks for. */
const CYCLE = { kind: "cycle", column: "name", field: "name" };

/** The name column's heading. */
const buildHeading = (
  parts: Pick<
    HeaderCellProps["heading"],
    "appliesTo" | "menu" | "resizable" | "sortable"
  >,
): HeaderCellProps["heading"] => ({
  column: { id: "name", header: "Name" },
  field: "name",
  ...parts,
});

/** The table's header row, as it draws it. */
const HeaderRow = ({ children }: { readonly children: ReactNode }) => (
  <table>
    <thead>
      <tr>{children}</tr>
    </thead>
  </table>
);

const mount = ({
  sortable = false,
  resizable = false,
  appliesTo = null,
  menu = sortable ? MENU : null,
  ...props
}: CaseProps = {}) => {
  const layout = createColumnLayout({
    table: "t",
    columns: [{ id: "name", sizing: { kind: "flex", weight: 1, minPx: 50 } }],
    presentation: createMachineProvider().provider.store.preferences,
  });
  const callbacks = {
    onSort: vi.fn(),
    onChangeColumn: vi.fn(),
    onClearRefusal: vi.fn(),
    announce: vi.fn(),
  };
  const view = render(
    <HeaderRow>
      <HeaderCell
        heading={buildHeading({ sortable, resizable, appliesTo, menu })}
        precedence={null}
        primary={false}
        destination={null}
        hydrated
        reason={null}
        columnsReason={null}
        interaction={createGridInteraction(layout)}
        bounds={{ min: 50, max: Number.POSITIVE_INFINITY }}
        width={120}
        labelId="name-label"
        {...callbacks}
        {...props}
      />
      <button type="button">Elsewhere</button>
    </HeaderRow>,
  );
  return { ...view, ...callbacks };
};

const getHeader = (): HTMLElement =>
  screen.getByRole("columnheader", { name: "Name" });

describe("HeaderCell", () => {
  describe("its control", () => {
    it("is a plain label on a column that does not sort", () => {
      mount();
      expect(getHeader()).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Name" })).toBeNull();
      expect(screen.queryByRole("link")).toBeNull();
    });

    it("is a link to the next ordering before scripts take over", () => {
      mount({ sortable: true, hydrated: false, destination: "?sort=name" });
      expect(screen.getByRole("link", { name: "Name" })).toHaveAttribute(
        "href",
        "?sort=name",
      );
      expect(
        screen.queryByRole("button", { name: /Column options/ }),
      ).toBeNull();
    });

    it("is a plain label before scripts where there is nowhere to lead", () => {
      mount({ sortable: true, hydrated: false });
      expect(screen.queryByRole("link")).toBeNull();
      expect(getHeader()).toBeInTheDocument();
    });

    it("sorts by the column alone on a click, and as a further term with Shift", () => {
      const { onSort } = mount({ sortable: true });
      const sort = screen.getByRole("button", { name: "Name" });
      fireEvent.click(sort);
      expect(onSort).toHaveBeenLastCalledWith({ ...CYCLE, additive: false });
      fireEvent.click(sort, { shiftKey: true });
      expect(onSort).toHaveBeenLastCalledWith({ ...CYCLE, additive: true });
    });

    it("adds a further term on Shift with Enter or Space, whose click carries no modifier", () => {
      const { onSort } = mount({ sortable: true });
      const sort = screen.getByRole("button", { name: "Name" });
      fireEvent.keyDown(sort, { key: "Enter", shiftKey: true });
      fireEvent.click(sort, { detail: 0 });
      expect(onSort).toHaveBeenLastCalledWith({ ...CYCLE, additive: true });
      fireEvent.keyUp(sort, { key: "Enter" });
      fireEvent.click(sort, { detail: 0 });
      expect(onSort).toHaveBeenLastCalledWith({ ...CYCLE, additive: false });
    });

    it("forgets a held Shift once a key other than an activation is pressed, or focus leaves", () => {
      const { onSort } = mount({ sortable: true });
      const sort = screen.getByRole("button", { name: "Name" });
      fireEvent.keyDown(sort, { key: " ", shiftKey: true });
      fireEvent.blur(sort);
      fireEvent.click(sort, { detail: 0 });
      expect(onSort).toHaveBeenLastCalledWith({ ...CYCLE, additive: false });
      fireEvent.keyDown(sort, { key: "a", shiftKey: true });
      fireEvent.keyUp(sort, { key: "a" });
      fireEvent.click(sort, { detail: 0 });
      expect(onSort).toHaveBeenLastCalledWith({ ...CYCLE, additive: false });
    });
  });

  describe("the ordering in force", () => {
    it("claims the sort, and says its direction and precedence", () => {
      mount({
        sortable: true,
        primary: true,
        precedence: { direction: "desc", position: 2, count: 3 },
      });
      expect(getHeader()).toHaveAttribute("aria-sort", "descending");
      expect(
        screen.getByRole("button", { name: "Name" }),
      ).toHaveAccessibleDescription("descending, 2nd of 3");
      expect(getHeader()).toHaveTextContent("2");
    });

    it("leaves the claim to the ordering's first column", () => {
      mount({
        sortable: true,
        precedence: { direction: "asc", position: 1, count: 1 },
      });
      expect(getHeader()).not.toHaveAttribute("aria-sort");
      expect(
        screen.getByRole("button", { name: "Name" }),
      ).toHaveAccessibleDescription("ascending");
    });

    it("describes a header with no control of its own itself", () => {
      mount({ precedence: { direction: "asc", position: 1, count: 1 } });
      expect(getHeader()).toHaveAccessibleDescription("ascending");
    });
  });

  describe("a scoped field", () => {
    it("reads the record types it applies to with its control", () => {
      mount({
        sortable: true,
        appliesTo: "Applies to vm",
        precedence: { direction: "asc", position: 1, count: 1 },
      });
      expect(
        screen.getByRole("button", { name: "Name" }),
      ).toHaveAccessibleDescription("ascending Applies to vm");
    });

    it("reads them with a header that has no control of its own", () => {
      mount({ appliesTo: "Applies to container, vm" });
      expect(getHeader()).toHaveAccessibleDescription(
        "Applies to container, vm",
      );
      expect(screen.getByText("Applies to container, vm")).not.toBeVisible();
    });
  });

  describe("a refusal's reason", () => {
    // jsdom's document never has focus; the cell tells the window losing
    // focus from the column losing it by asking.
    beforeEach(() => {
      vi.spyOn(document, "hasFocus").mockReturnValue(true);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("stands beside the control while focus stays in the column", () => {
      const { onClearRefusal } = mount({
        sortable: true,
        reason: "This source cannot sort by name.",
      });
      expect(getHeader()).toHaveTextContent("This source cannot sort by name.");
      fireEvent.blur(screen.getByRole("button", { name: "Name" }), {
        relatedTarget: screen.getByRole("button", { name: /Column options/ }),
      });
      expect(onClearRefusal).not.toHaveBeenCalled();
    });

    it("goes once focus leaves the column", () => {
      const { onClearRefusal } = mount({ sortable: true, reason: "Refused." });
      fireEvent.blur(screen.getByRole("button", { name: "Name" }), {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(onClearRefusal).toHaveBeenCalledTimes(1);
    });

    it("stays when the window loses focus rather than the column", () => {
      const { onClearRefusal } = mount({ sortable: true, reason: "Refused." });
      vi.mocked(document.hasFocus).mockReturnValue(false);
      fireEvent.blur(screen.getByRole("button", { name: "Name" }));
      expect(onClearRefusal).not.toHaveBeenCalled();
    });
  });

  describe("its reason as a popover", () => {
    const showPopover = vi.fn();
    const hidePopover = vi.fn();

    beforeEach(() => {
      Object.assign(HTMLElement.prototype, { showPopover, hidePopover });
      vi.stubGlobal("CSS", { supports: () => true });
    });

    afterEach(() => {
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
      Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
      vi.unstubAllGlobals();
      showPopover.mockClear();
      hidePopover.mockClear();
    });

    /** Draw the cell again with these props, as the table does. */
    const redraw = (
      rerender: (ui: ReactNode) => void,
      { sortable = true, ...props }: CaseProps,
    ) =>
      rerender(
        <HeaderRow>
          <HeaderCell
            heading={buildHeading({
              sortable,
              resizable: false,
              appliesTo: null,
              menu: null,
            })}
            precedence={null}
            primary={false}
            destination={null}
            hydrated
            reason={null}
            columnsReason={null}
            interaction={createGridInteraction(
              createColumnLayout({
                table: "t",
                columns: [],
                presentation:
                  createMachineProvider().provider.store.preferences,
              }),
            )}
            bounds={{ min: 50, max: Number.POSITIVE_INFINITY }}
            width={120}
            labelId="name-label"
            onSort={() => {}}
            onChangeColumn={() => {}}
            onClearRefusal={() => {}}
            announce={() => {}}
            {...props}
          />
        </HeaderRow>,
      );

    it("is a manual popover in the cell, beside the control", () => {
      mount({ sortable: true, reason: "Refused." });
      const reason = getHeader().querySelector(":scope > .sort-reason");
      expect(reason?.tagName).toBe("SPAN");
      expect(reason).toHaveAttribute("popover", "manual");
      expect(reason).toHaveTextContent("Refused.");
    });

    it("shows on the cell while the reason stands, and hides once it goes", () => {
      const { rerender } = mount({ sortable: true });
      expect(showPopover).not.toHaveBeenCalled();
      redraw(rerender, { reason: "Refused." });
      redraw(rerender, { reason: "Refused again." });
      expect(showPopover).toHaveBeenCalledTimes(1);
      expect(showPopover).toHaveBeenCalledWith({ source: getHeader() });
      redraw(rerender, { reason: null });
      expect(hidePopover).toHaveBeenCalledTimes(1);
    });

    it("shows a reason again once its span is drawn anew", () => {
      const { rerender } = mount({ sortable: true, reason: "Refused." });
      expect(showPopover).toHaveBeenCalledTimes(1);
      redraw(rerender, { sortable: false, reason: "Refused." });
      redraw(rerender, { sortable: true, reason: "Refused." });
      expect(showPopover).toHaveBeenCalledTimes(2);
    });

    it("leaves the reason in the cell where anchoring is unsupported", () => {
      vi.stubGlobal("CSS", { supports: () => false });
      mount({ sortable: true, reason: "Refused." });
      expect(showPopover).not.toHaveBeenCalled();
    });

    it("leaves the reason in the cell where CSS cannot be asked", () => {
      vi.unstubAllGlobals();
      vi.stubGlobal("CSS", undefined);
      mount({ sortable: true, reason: "Refused." });
      expect(showPopover).not.toHaveBeenCalled();
    });

    it("leaves the reason in the cell where there is no popover API", () => {
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
      vi.unstubAllGlobals();
      mount({ sortable: true, reason: "Refused." });
      expect(getHeader().querySelector(".sort-reason")).toHaveTextContent(
        "Refused.",
      );
    });

    it("sits beside the menu whose open state hides it", async () => {
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
      Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
      onTestFinished(installPopoverStandIn());
      mount({ sortable: true, reason: "Refused." });
      const trigger = screen.getByRole("button", {
        name: "Column options for Name",
      });
      await openMenuFrom(trigger);
      // The stylesheet hides the reason while this button's menu is open.
      expect(
        getHeader().querySelector(
          ':scope > .ds.data-table-header-menu[aria-expanded="true"]',
        ),
      ).toBe(trigger);
      expect(getHeader().querySelector(":scope > .sort-reason")).not.toBeNull();
    });
  });

  describe("its menu and handle", () => {
    it("offers a menu once scripts run, wherever it has something to do", () => {
      mount({ menu: MENU });
      expect(
        screen.getByRole("button", { name: "Column options for Name" }),
      ).toBeInTheDocument();
    });

    it("offers no menu for a column that can be neither sorted, hidden nor moved", () => {
      mount();
      expect(
        screen.queryByRole("button", { name: /Column options/ }),
      ).toBeNull();
    });

    it("offers a resize handle named by the header once scripts run", () => {
      mount({ resizable: true });
      expect(screen.getByRole("separator", { name: "Name" })).toHaveAttribute(
        "aria-valuenow",
        "120",
      );
    });

    it("offers no resize handle before scripts run, only its hidden place", () => {
      mount({ resizable: true, hydrated: false });
      expect(screen.queryByRole("separator")).toBeNull();
      expect(
        getHeader().querySelector(":scope > .handle-slot"),
      ).toHaveAttribute("aria-hidden", "true");
    });

    it("keeps no place for a column that does not resize", () => {
      mount({ hydrated: false });
      expect(getHeader().querySelector(".handle-slot")).toBeNull();
    });
  });

  it("takes the native props of its root, merging the class name", () => {
    mount({ className: "pinned", title: "Machine name" });
    expect(getHeader()).toHaveClass("ds", "data-table-header-cell", "pinned");
    expect(getHeader()).toHaveAttribute("title", "Machine name");
  });
});
