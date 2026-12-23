import { describe, expect, it } from "vitest";
import { createCollection } from "../collection/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import {
  createRequestNavigation,
  type NavigationAdapter,
} from "../navigation/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import { createArraySource } from "../source/index.js";
import presentRefusals from "./presentRefusals.js";

const machines = createCollection({
  identify: (row: { readonly id: string }) => row.id,
  fields: [
    { field: "status", kind: "choices", options: ["failed"], label: "Status" },
    { field: "cpu", kind: "number", label: "CPU" },
  ],
});

const follow = (params: string, isScripted = false) => {
  const navigation: NavigationAdapter = createRequestNavigation({
    url: `/m?${params}`,
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source: createArraySource({ collection: machines, rows: [] }),
    navigation,
  });
  return {
    issues: provider.store.query.state.get().refused,
    params: navigation.read(),
    spellHref: navigation.spellHref,
    messages: resolveMessages({}),
    names: resolveLabels(machines, {}),
    isScripted,
  };
};
const listNames = (params: string) =>
  presentRefusals(follow(params)).refusals.map(({ text }) =>
    text.slice(0, text.indexOf(":")),
  );

describe("presentRefusals", () => {
  it("gives each its reason, and a Clear where it holds the query back", () => {
    const { refusals } = presentRefusals(
      follow("tab=a&status=melted&sort=nope__desc"),
    );
    expect(refusals).toMatchObject([
      {
        text: 'Status: "melted" is not an option of "status".',
        clear: {
          label: "Clear Status",
          href: "/m?tab=a&sort=nope__desc",
        },
      },
      {
        text: 'Sort: "nope" is not a field of this collection.',
        clear: null,
      },
    ]);
  });

  it("names a parameter that is no filter by its control's words", () => {
    expect(listNames("page=0&size=0&q=a").sort()).toEqual([
      "Items per page",
      "Page",
      "Search",
    ]);
  });

  it("names a grouping by the fields the address groups by, or as a grouping", () => {
    const scene = follow("group=status&group=cpu");
    const issue = {
      parameter: "group",
      code: "undeclared-group",
      reason: "no groups",
      field: null,
    } as unknown as (typeof scene.issues)[number];
    const name = (params: URLSearchParams) =>
      presentRefusals({ ...scene, issues: [issue], params }).refusals.at(0)
        ?.text;
    expect(name(scene.params)).toBe("Status, CPU: no groups.");
    expect(name(new URLSearchParams())).toBe("Grouping: no groups.");
  });

  it("hands focus to the next Clear, the one before, or the group", () => {
    const { acts } = presentRefusals(follow("status=melted&cpu__gte=lots"));
    const [first, second] = acts;
    expect(acts).toMatchObject([
      { kind: "forget", parameter: "status", focus: second?.id },
      { kind: "forget", parameter: "cpu__gte", focus: first?.id },
    ]);
    expect(presentRefusals(follow("status=melted")).acts).toMatchObject([
      { focus: "filters" },
    ]);
  });

  it("has no Clear for what the address no longer carries, and no link once scripts run or without an address", () => {
    const scene = follow("status=melted");
    expect(
      presentRefusals({ ...scene, params: new URLSearchParams() }).refusals,
    ).toMatchObject([{ clear: null }]);
    expect(
      presentRefusals(follow("status=melted", true)).refusals,
    ).toMatchObject([{ clear: { href: null } }]);
    expect(
      presentRefusals({ ...scene, spellHref: undefined }).refusals,
    ).toMatchObject([{ clear: { href: null } }]);
  });
});
