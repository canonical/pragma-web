import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import createActivityProvider from "../../../../../../testing/createActivityProvider.js";
import type { UseDateTimeFormatsResult } from "../../hooks/index.js";
import type { SizedEvent } from "../../utils/index.js";
import { EventList } from "./index.js";
import type { NamedEvent } from "./types.js";

const formats: UseDateTimeFormatsResult = {
  mode: "absolute",
  toggle: () => {},
  toggleable: false,
  tooltip: false,
  format: (value) => ({ display: `on ${value}`, alternate: "earlier" }),
};

const event = (
  id: string,
  actorName: string,
  description: string,
  size: SizedEvent<NamedEvent>["size"] = "large",
): SizedEvent<NamedEvent> => ({
  item: {
    id,
    name: `${actorName} ${description}`,
    dateTime: "2024-06-15T09:00:00Z",
    actorId: actorName,
    actorName,
    description,
  },
  size,
});

const events = [
  event("a-1", "Jane Doe", "Left a comment"),
  event("a-2", "John Roe", "Pushed", "medium"),
];

describe("EventList", () => {
  it("draws the page's events, in order, as an ordered list", () => {
    render(
      <EventList
        events={events}
        dateTimePosition="trailing"
        formats={formats}
        expansion={false}
        selection={null}
        renderItem={null}
        order={null}
        isFiltered={false}
        total={{ kind: "exact", value: 2 }}
        requestMore={null}
        moreHref={null}
      />,
    );
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    const items = screen.getAllByRole("listitem");
    expect(items[0]?.textContent).toContain("Jane Doe");
    expect(items[0]?.textContent).toContain("Left a comment");
    expect(items[1]?.textContent).toContain("John Roe");
    expect(items[1]?.textContent).toContain("Pushed");
  });

  it("gives every event a checkbox when the page is selectable", () => {
    const { provider } = createActivityProvider();
    render(
      <EventList
        events={events}
        dateTimePosition="trailing"
        formats={formats}
        expansion={false}
        selection={provider.selection}
        renderItem={null}
        order={null}
        isFiltered={false}
        total={{ kind: "exact", value: 2 }}
        requestMore={null}
        moreHref={null}
      />,
    );
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  });
});
