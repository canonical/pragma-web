/**
 * The entity page's warm-store proof (the P-2 exit criterion, applied to
 * the P-5 view): a store seeded with the captured fixture renders every
 * region WITHOUT the network being consulted — with teeth, because the
 * same render against an empty store does hit the network. Plus the two
 * data postures the catalog links into: Card (populated subcomponents) and
 * the null component (ruling R4's in-canvas not-found).
 */

import { render, screen, within } from "@testing-library/react";
import { RelayEnvironmentProvider } from "react-relay";
import type { FetchFunction } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment } from "#testing";
import componentEntityRecordsButton from "../__fixtures__/componentEntityRecordsButton.js";
import componentEntityRecordsCard from "../__fixtures__/componentEntityRecordsCard.js";
import componentEntityRecordsCardHeader from "../__fixtures__/componentEntityRecordsCardHeader.js";
import componentEntityRecordsIconButton from "../__fixtures__/componentEntityRecordsIconButton.js";
import {
  BUTTON_URI,
  CARD_HEADER_URI,
  CARD_URI,
  entityPageAt,
  ICON_BUTTON_URI,
} from "../__fixtures__/entityPageHarness.js";
import ComponentEntityPage from "./ComponentEntityPage.js";

/** A fetch spy that never settles: any call means "the network was hit". */
const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

/** An unknown URI resolved to null — the server's own answer, verbatim. */
const NO_SUCH_URI = "ds:no.such.component";
const notFoundRecords = {
  "client:root": {
    __id: "client:root",
    __typename: "__Root",
    'component(uri:"ds:no.such.component")': null,
    'subcomponent(uri:"ds:no.such.component")': null,
  },
} as unknown as RecordMap;

describe("ComponentEntityPage against a warm store", () => {
  it("renders every region from the Button fixture without fetching", () => {
    const fetchFn = createFetchSpy();
    render(entityPageAt(BUTTON_URI, componentEntityRecordsButton, fetchFn));

    // Header: name as h1, URI in code voice, tier, summary.
    expect(
      screen.getByRole("heading", { level: 1, name: "Button" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(BUTTON_URI).length).toBeGreaterThan(0);
    expect(screen.getByText("Tier", { selector: "dt" })).toBeInTheDocument();
    expect(screen.getByText("Global", { selector: "dd" })).toBeInTheDocument();
    expect(
      screen.getByText(/Buttons trigger actions within an interface/),
    ).toBeInTheDocument();
    // Properties: the five captured rows, verbatim plain text (R8).
    for (const name of [
      "anticipation",
      "content",
      "icon",
      "size",
      "variantSpecial",
    ]) {
      expect(screen.getByRole("rowheader", { name })).toBeInTheDocument();
    }
    // Relations: no subcomponents ("None."), both modifier families —
    // which the closing NeighbourhoodWell now mentions AGAIN as chips, so
    // the page legitimately names each noun twice (list + graph).
    expect(screen.getByText("None.")).toBeInTheDocument();
    expect(screen.getAllByText("Anticipation").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Importance").length).toBeGreaterThan(0);
    // The well itself: its heading and the subject's centre chip.
    expect(
      screen.getByRole("heading", { level: 2, name: "Neighbourhood" }),
    ).toBeInTheDocument();
    // The in-page index lives in the side navigation, not beside the page.
    expect(
      screen.queryByRole("navigation", { name: "On this page" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("complementary", { name: "Quick facts" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Example" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Usage", level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Button$/ })).toHaveLength(7);
    // Head: the document title, composed from the page's own <Head> and the
    // harness's title template — the same pair the server renders.
    expect(document.title).toBe("Button — Pragma docs");
    // …and the network was NEVER consulted.
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("has teeth: the same render against an empty store hits the network", () => {
    const fetchFn = createFetchSpy();
    render(entityPageAt(BUTTON_URI, undefined, fetchFn));

    expect(screen.getByText("Loading the component…")).toBeInTheDocument();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("renders Card's populated subcomponents from its fixture, no fetch", () => {
    const fetchFn = createFetchSpy();
    render(entityPageAt(CARD_URI, componentEntityRecordsCard, fetchFn));

    expect(
      screen.getByRole("heading", { level: 1, name: "Card" }),
    ).toBeInTheDocument();
    // Each subcomponent appears in the relations list AND as a well chip.
    for (const name of [
      "Card.Content",
      "Card.Footer",
      "Card.Header",
      "Card.Image",
      "Card.Thumbnail",
    ]) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("lists Card's parts as links in the Anatomy section", () => {
    const fetchFn = createFetchSpy();
    render(entityPageAt(CARD_URI, componentEntityRecordsCard, fetchFn));

    const anatomy = screen.getByRole("region", { name: "Anatomy" });
    const parts = within(anatomy).getByRole("region", { name: "Parts" });
    expect(
      within(parts)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Card.Content", "/components/ds%3Aglobal.subcomponent.card-content"],
      ["Card.Footer", "/components/ds%3Aglobal.subcomponent.card-footer"],
      ["Card.Header", "/components/ds%3Aglobal.subcomponent.card-header"],
      ["Card.Image", "/components/ds%3Aglobal.subcomponent.card-image"],
      ["Card.Thumbnail", "/components/ds%3Aglobal.subcomponent.card-thumbnail"],
    ]);
    expect(
      within(anatomy).queryByRole("region", { name: "Specialized by" }),
    ).toBeNull();
    expect(
      screen.queryByText("Specializes", { selector: "dt" }),
    ).not.toBeInTheDocument();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("lists Button's family members under Specialized by, linked", () => {
    const fetchFn = createFetchSpy();
    render(entityPageAt(BUTTON_URI, componentEntityRecordsButton, fetchFn));

    const anatomy = screen.getByRole("region", { name: "Anatomy" });
    const family = within(anatomy).getByRole("region", {
      name: "Specialized by",
    });
    expect(
      within(family)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["DropdownButton", "/components/ds%3Aglobal.component.dropdown_button"],
      ["IconButton", "/components/ds%3Aglobal.component.icon_button"],
      [
        "FilterButton",
        "/components/ds%3Aglobal_dataviews.component.filter_button",
      ],
    ]);
    expect(within(anatomy).queryByRole("region", { name: "Parts" })).toBeNull();
  });

  it("links a specializing component back to its parent in the header", () => {
    const fetchFn = createFetchSpy();
    render(
      entityPageAt(ICON_BUTTON_URI, componentEntityRecordsIconButton, fetchFn),
    );

    const specializes = screen.getByText("Specializes", { selector: "dt" });
    const link = within(
      specializes.nextElementSibling as HTMLElement,
    ).getByRole("link", { name: "Button" });
    expect(link.getAttribute("href")).toBe(
      "/components/ds%3Aglobal.component.button",
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("renders a part's own page with a Part of link to its parent", () => {
    const fetchFn = createFetchSpy();
    render(
      entityPageAt(CARD_HEADER_URI, componentEntityRecordsCardHeader, fetchFn),
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Card.Header" }),
    ).toBeInTheDocument();
    const partOf = screen.getByText("Part of", { selector: "dt" });
    const link = within(partOf.nextElementSibling as HTMLElement).getByRole(
      "link",
      { name: "Card" },
    );
    expect(link.getAttribute("href")).toBe(
      "/components/ds%3Aglobal.component.card",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(document.title).toBe("Card.Header — Pragma docs");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("renders the in-canvas not-found alert for a null component (R4), no fetch", () => {
    const fetchFn = createFetchSpy();
    render(entityPageAt(NO_SUCH_URI, notFoundRecords, fetchFn));

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("No component found at");
    expect(alert.textContent).toContain(NO_SUCH_URI);
    // The not-found branch titles itself too, through the same pair.
    expect(document.title).toBe("Component not found — Pragma docs");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("keeps the data-view marker outside the suspending interior", () => {
    const fetchFn = createFetchSpy();
    const { container } = render(
      <RelayEnvironmentProvider
        environment={createTestEnvironment({ fetchFn })}
      >
        <ComponentEntityPage params={{ uri: BUTTON_URI }} />
      </RelayEnvironmentProvider>,
    );
    // Suspended interior — the marker still stands (the frame suite keys
    // the entity canvas off it).
    const section = container.querySelector('[data-view="component-entity"]');
    expect(section).not.toBeNull();
    expect(section?.textContent).toContain("Loading the component…");
  });
});
