import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import createProfile from "./createProfile.js";

describe("createProfile", () => {
  it("records what a commit drew, and the cells rendered since the last", () => {
    const { countCell, commits, record } = createProfile("Machines", "Quick");
    render(
      <>
        <input aria-label="Quick" defaultValue="host" />
        <table aria-label="Machines" aria-busy="false">
          <thead>
            <tr>
              <th>Name</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{countCell({ value: "alpha" })}</td>
            </tr>
          </tbody>
        </table>
      </>,
    );
    record();
    record();
    expect(commits).toEqual([
      {
        text: "host",
        cells: 1,
        busy: "false",
        first: "alpha",
        headers: ["Name"],
        rowCells: 1,
      },
      {
        text: "host",
        cells: 0,
        busy: "false",
        first: "alpha",
        headers: ["Name"],
        rowCells: 1,
      },
    ]);
  });

  it("records a table with no body row as drawing none", () => {
    const { commits, record } = createProfile("Machines", "Quick");
    render(
      <>
        <input aria-label="Quick" defaultValue="" />
        <table aria-label="Machines">
          <tbody />
        </table>
      </>,
    );
    record();
    expect(commits).toEqual([
      {
        text: "",
        cells: 0,
        busy: null,
        first: null,
        headers: [],
        rowCells: 0,
      },
    ]);
  });
});
