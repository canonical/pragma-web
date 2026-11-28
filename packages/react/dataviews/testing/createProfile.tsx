import { screen } from "@testing-library/react";
import type { ReactElement } from "react";
import type { DisplayFieldCellProps } from "../src/lib/common/index.js";
import type { Profile, ProfiledCommit } from "./types.js";

/**
 * A profile of one table beside one input: a cell that counts its renders,
 * and a Profiler callback that records what each commit drew.
 *
 * @note Impure: the cell and the callback write to the profile's counters
 * and its list of commits.
 */
export default function createProfile(table: string, input: string): Profile {
  let cells = 0;
  let counted = 0;
  const commits: ProfiledCommit[] = [];
  const countCell = ({
    value,
  }: Pick<DisplayFieldCellProps, "value">): ReactElement => {
    cells += 1;
    return <>{String(value)}</>;
  };
  const record = (): void => {
    const drawn = screen.getByRole("table", { name: table });
    commits.push({
      text: screen.getByRole<HTMLInputElement>("textbox", { name: input })
        .value,
      cells: cells - counted,
      busy: drawn.getAttribute("aria-busy"),
      first: drawn.querySelector("tbody tr")?.textContent ?? null,
      // Each header's name, before the menu its cell also holds.
      headers: [...drawn.querySelectorAll("th")].map((header) =>
        String(header.textContent).replace(/Column options[\s\S]*$/, ""),
      ),
      rowCells: drawn.querySelector("tbody tr")?.children.length ?? 0,
    });
    counted = cells;
  };
  return { countCell, commits, record };
}
