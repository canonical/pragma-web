import {
  createDataViewsProvider,
  readProviderHost,
} from "../../../src/lib/provider/index.js";
import type { Query } from "../../../src/lib/query/index.js";
import type { SourceRefusal } from "../../../src/lib/result/index.js";
import {
  createArraySource,
  type Source,
  type SourceCapabilities,
} from "../../../src/lib/source/index.js";
import { createSavedViews } from "../../../src/lib/views/index.js";
import createManualSource from "../../createManualSource.js";
import createRecordingNavigation from "../../createRecordingNavigation.js";
import { BY_NUMBER, FORWARD_CURSORS } from "../../fixtures.js";
import type { CaseGiven } from "../cases/index.js";
import buildDelivery from "./buildDelivery.js";
import createCaseViewStore from "./createCaseViewStore.js";
import createExampleEndpoint from "./createExampleEndpoint.js";
import spellConjunct from "./spellConjunct.js";
import type { ScenarioStage } from "./types.js";

/** What the case's source declares, over what an array source does. */
const declareFor = (
  given: CaseGiven,
  base: SourceCapabilities,
): SourceCapabilities => ({
  ...base,
  filter: given.operators ?? base.filter,
  search: given.searchable === false ? null : base.search,
  sort: { ...base.sort, terms: given.sortTerms ?? base.sort.terms },
  pagination: given.cursors === true ? FORWARD_CURSORS : BY_NUMBER,
});

/** The refusal of a query holding the conjunct a case's source refuses. */
const listRefusalsFor =
  ({ refusing }: CaseGiven) =>
  ({ slice }: Query): readonly SourceRefusal[] =>
    slice.filter.flatMap((predicate) =>
      refusing !== undefined && spellConjunct(predicate) === refusing.conjunct
        ? [
            {
              part: "filter",
              code: "unsupported-combination",
              field: predicate.field,
              operator: predicate.operator,
              reason: refusing.reason,
            },
          ]
        : [],
    );

/**
 * Build the provider a case starts from, and the world around it: the
 * source it answers by hand, the address, another tab's saved views.
 *
 * @note Impure: records the requests made and the moves of the address.
 */
export default function createScenarioStage(given: CaseGiven): ScenarioStage {
  const { records, views, unreadableViews } = given;
  const { collection } = records;
  const array = createArraySource({
    rows: records.rows,
    collection,
    searchFields: ["name"],
    defaultSort: given.defaultSort,
  });
  const capabilities = declareFor(given, array.capabilities);
  const listRefusals = listRefusalsFor(given);
  const manual = createManualSource({ capabilities, listRefusals });
  let requests = 0;
  const example =
    given.endpoint === undefined ? null : createExampleEndpoint(given.endpoint);
  const base =
    example?.source ?? (given.manual === true ? manual.source : array);
  const source: Source = {
    ...base,
    ...(example === null ? { capabilities, listRefusals } : {}),
    execute(request, deliver) {
      requests += 1;
      return base.execute(request, deliver);
    },
  };
  const address = createRecordingNavigation({ href: `/?${given.url ?? ""}` });
  const tab = createCaseViewStore(views ?? [], unreadableViews);
  const provider = createDataViewsProvider({
    collection,
    source,
    facets: given.facets,
    views:
      views === undefined && unreadableViews === undefined
        ? undefined
        : createSavedViews(tab.store),
    ...(given.url === undefined
      ? { initialState: { query: given.query } }
      : { navigation: address.navigation }),
  });
  const { store } = provider;
  if (given.preferences !== undefined) {
    store.preferences.arrange(given.preferences);
  }
  if (given.selection !== undefined) {
    store.visit.selection.set(given.selection);
  }
  let begunAt = 0;
  return {
    provider,
    begin: () => {
      requests = 0;
      begunAt = address.writes.length;
      // A server reads what its source holds as it draws, asking for nothing.
      if (given.scripts === false) provider.refresh();
    },
    perform: async (step) => {
      if ("answer" in step) {
        manual.readLatest().deliver(buildDelivery(step.answer, records));
      } else if ("navigate" in step) {
        address.move(step.navigate);
      } else if ("refresh" in step) {
        readProviderHost(provider).refresh();
      } else if ("setSearch" in step) {
        store.query.setSearch(step.setSearch);
      } else if ("setPredicate" in step) {
        store.query.setPredicate(step.setPredicate);
      } else if ("adopt" in step) {
        const { slice, window } = store.query.state.get();
        readProviderHost(provider).adopt(
          { slice: { ...slice, filter: step.adopt }, window },
          "adopt",
          null,
        );
      } else if ("select" in step) {
        store.visit.selection.set(step.select);
      } else if ("openView" in step) {
        await provider.views?.open(step.openView);
      } else if ("allowViews" in step) {
        tab.allow();
      } else {
        tab.change(step.changeView, step.query);
      }
    },
    answerAll: async () => {
      await example?.answerAll();
    },
    read: () => {
      const { slice, window, refused } = store.query.state.get();
      return {
        filter: slice.filter.map(spellConjunct).sort(),
        sort: slice.sort.map(({ field, direction }) => `${field} ${direction}`),
        search: slice.search,
        page: window.page,
        size: window.size,
        cursor: window.cursor,
        refused: refused.length,
        selection: [...store.visit.state.get().selection.ids],
        preferences: store.preferences.state.get().presentation,
        url: address.navigation.read().toString(),
        requests,
        history: address.writes.slice(begunAt).map(([, history]) => history),
      };
    },
  };
}
