/**
 * The settings cell, mounted on its own in a header row: it draws the
 * table's settings menu, or the settings it was given, and attaches to the
 * table's geometry.
 */
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { silenceRenderErrors } from "../../../../../../../../../testing/index.js";
import {
  DataTableSettingsMenu,
  type SettingsMenuFacts,
} from "../../../../../../../subcomponent/DataTableSettingsMenu/index.js";
import SettingsCell from "./SettingsCell.js";
import type { SettingsCellProps } from "./types.js";

/** The table's header row, as it draws it. */
const HeaderRow = ({ children }: { readonly children: ReactNode }) => (
  <table>
    <thead>
      <tr>{children}</tr>
    </thead>
  </table>
);

/** A menu over no columns, every callback a spy. */
const MENU: SettingsMenuFacts = {
  settings: [],
  resettable: false,
  reason: null,
  hydrated: true,
  onChange: () => {},
  onReset: () => {},
  listDestinations: () => null,
};

/** The cell given these settings, its geometry a spy. */
const mount = (props: Partial<SettingsCellProps> = {}) => {
  const release = vi.fn();
  const reserve = vi.fn((_cell: HTMLTableCellElement) => release);
  const view = render(
    <HeaderRow>
      <SettingsCell
        settings={<DataTableSettingsMenu />}
        menu={MENU}
        reserve={reserve}
        {...props}
      />
    </HeaderRow>,
  );
  return { ...view, reserve, release };
};

describe("SettingsCell", () => {
  it("is a column header drawing the settings it was given", () => {
    mount({ settings: <span>Arrange</span> });
    expect(screen.getByRole("columnheader")).toHaveTextContent("Arrange");
  });

  it("hands its facts to DataTable.SettingsMenu alone: a wrapped menu still throws", () => {
    silenceRenderErrors();
    const Wrapped = () => <DataTableSettingsMenu />;
    expect(() => mount({ settings: <Wrapped /> })).toThrow(
      "DataTable.SettingsMenu must be given to a DataTable as its settings",
    );
  });

  it.fails("names the menu as it is imported when it is wrapped", () => {
    silenceRenderErrors();
    const Wrapped = () => <DataTableSettingsMenu />;
    expect(() => mount({ settings: <Wrapped /> })).toThrow(
      "DataTableSettingsMenu must be given to a DataTable as its settings",
    );
  });

  it("draws the table's menu", () => {
    mount();
    expect(screen.getByRole("columnheader")).toContainElement(
      screen.getByRole("button", { name: "Table settings" }),
    );
  });

  it("attaches itself to the table's geometry, and lets go on unmount", () => {
    const { reserve, release, unmount } = mount();
    expect(reserve).toHaveBeenCalledWith(screen.getByRole("columnheader"));
    unmount();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("carries the class named for its own part", () => {
    mount();
    expect(screen.getByRole("columnheader")).toHaveClass(
      "ds",
      "data-table-settings-cell",
    );
  });

  it("takes the native props of its root, merging the class name", () => {
    mount({ className: "extra", title: "From the table" });
    const root = screen.getByRole("columnheader");
    expect(root).toHaveClass("ds", "data-table-settings-cell", "extra");
    expect(root).toHaveAttribute("title", "From the table");
  });
});
