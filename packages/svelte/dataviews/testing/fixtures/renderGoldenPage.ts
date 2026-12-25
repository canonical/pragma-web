import {
  createArraySource,
  createDataViewsProvider,
  createRequestNavigation,
} from "@canonical/dataviews-core";
import {
  spareMachineCollection,
  spareMachines,
} from "@canonical/dataviews-core/testing";
import { render } from "svelte/server";
import ServedBar from "../../src/storybook/bar/ServedBar.svelte";
import FilteredRecords from "../../src/storybook/FilteredRecords.svelte";
import PagedMachines from "../../src/storybook/PagedMachines.svelte";
import { type GoldenPage, goldenPages } from "../fixtures.goldenPages.js";

/** The filters over the spare machines, as their stories draw them. */
const SpareFilters = FilteredRecords<
  typeof spareMachineCollection.schema.fields,
  (typeof spareMachines)[number],
  object
>;

/** Each page as its story without scripts draws it, at an address. */
const DRAWN: Readonly<Record<GoldenPage, (url: string) => string>> = {
  pagination: (url) =>
    render(PagedMachines, {
      props: {
        sizes: [5, 10, 25],
        options: { navigation: () => createRequestNavigation({ url }) },
      },
    }).body,
  filters: (url) =>
    render(SpareFilters, {
      props: {
        create: () =>
          createDataViewsProvider({
            collection: spareMachineCollection,
            source: createArraySource({
              rows: spareMachines,
              collection: spareMachineCollection,
            }),
            navigation: createRequestNavigation({ url }),
          }),
      },
    }).body,
  queryBar: (url) => render(ServedBar, { props: { href: url } }).body,
};

/**
 * Render one page of the comparison with React as a server sends it.
 *
 * @param name - The page.
 * @returns The page's markup, with the marks hydration reads.
 */
export default function renderGoldenPage(name: GoldenPage): string {
  return DRAWN[name](`https://example.test/machines?${goldenPages[name]}`);
}
