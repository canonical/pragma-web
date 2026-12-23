import { render, screen } from "@testing-library/react";
import { useContext } from "react";
import { describe, expect, it } from "vitest";
import SettingsMenuContext from "./SettingsMenuContext.js";
import type { SettingsMenuFacts } from "./types.js";

/** Says whether the context holds the menu's facts, and how many columns. */
const ReadFacts = () => {
  const menu = useContext(SettingsMenuContext);
  return <output>{menu === null ? "none" : menu.settings.length}</output>;
};

/** A menu over no columns. */
const MENU: SettingsMenuFacts = {
  settings: [],
  resettable: false,
  reason: null,
  hydrated: true,
  onChange: () => {},
  onReset: () => {},
  linked: false,
  spellHref: () => null,
};

describe("SettingsMenuContext", () => {
  it("holds no facts outside a table's settings cell", () => {
    render(<ReadFacts />);
    expect(screen.getByRole("status")).toHaveTextContent("none");
  });

  it("hands the menu the facts its cell provides", () => {
    render(
      <SettingsMenuContext value={MENU}>
        <ReadFacts />
      </SettingsMenuContext>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("0");
  });
});
