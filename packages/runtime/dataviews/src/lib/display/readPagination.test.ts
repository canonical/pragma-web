import { describe, expect, it } from "vitest";
import {
  buildSettledPage,
  countExactly,
  createManualSource,
  createRecordingNavigation,
  declare,
  FORWARD_CURSORS,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import type { SourcePage } from "../result/index.js";
import type { PaginationCapabilities } from "../source/index.js";
import readPagination from "./readPagination.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
  noun: { singular: "machine", plural: "machines" },
});
const messages = resolveMessages();

/** A bar over one answered page, at an address or without one. */
const createBar = ({
  at = "",
  hasAddress = true,
  page,
  pagination,
}: {
  readonly at?: string;
  readonly hasAddress?: boolean;
  readonly page?: SourcePage<{ readonly id: string }>;
  readonly pagination?: PaginationCapabilities;
}) => {
  const { source, readLatest } = createManualSource<{ readonly id: string }>({
    capabilities: declare({
      counts: { matched: "exact", pageable: "exact" },
      ...(pagination === undefined ? {} : { pagination }),
    }),
    listRefusals: () => [],
  });
  const { navigation } = createRecordingNavigation(
    hasAddress ? { href: `/machines${at}` } : { params: at },
  );
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation,
  });
  observeUntilFinished(provider);
  if (page !== undefined) readLatest().deliver({ status: "succeeded", page });
  const names = resolveLabels(machines);
  return (sizes?: readonly number[]) =>
    readPagination({ provider, messages, names }, sizes);
};

describe("readPagination", () => {
  it("says which rows show, and where each move leads", () => {
    const read = createBar({
      at: "?theme=dark&page=2&size=50",
      page: buildSettledPage({ rows: 50, pageable: countExactly(120) }),
    });
    const view = read();
    expect(view.summary).toBe(
      messages.rowsShown({
        first: 51,
        shown: 50,
        total: countExactly(120),
        noun: machines.noun,
      }),
    );
    expect(view).toMatchObject({
      page: 2,
      pageCountLabel: messages.pageCount(3),
      pageOptions: [1, 2, 3],
      size: 50,
      sizeOptions: [50, 75, 100],
      moves: {
        first: {
          label: messages.goToFirstPage,
          reachable: true,
          window: { page: 1, cursor: null },
          href: "/machines?theme=dark&page=1&size=50",
        },
        previous: { reachable: true, window: { page: 1, cursor: null } },
        next: { reachable: true, window: { page: 3, cursor: null } },
        last: {
          reachable: true,
          href: "/machines?theme=dark&page=3&size=50",
        },
      },
    });
  });

  it("carries in each form what its own control does not submit", () => {
    const { forms } = createBar({ at: "?theme=dark&page=2&size=50" })();
    const list = (fields: readonly { name: string; value: string }[] = []) =>
      fields.map(({ name, value }) => `${name}=${value}`);
    expect(list(forms?.page)).toEqual(["theme=dark", "size=50"]);
    expect(list(forms?.size)).toEqual(["theme=dark"]);
  });

  it("has no form and no link without an address", () => {
    const { forms, moves } = createBar({ hasAddress: false })();
    expect(forms).toBeNull();
    expect(moves.next.href).toBeNull();
  });

  it("says nothing of the rows before the query is answered", () => {
    expect(createBar({})()).toMatchObject({
      summary: "",
      pageCountLabel: null,
      pageOptions: [1],
      moves: {
        first: { reachable: false },
        previous: { reachable: false },
        next: { reachable: false },
        last: { reachable: false },
      },
    });
  });

  it("offers a page past the last, and steps back to the last there is", () => {
    const view = createBar({
      at: "?page=7&size=50",
      page: buildSettledPage({ rows: 0, pageable: countExactly(60) }),
    })();
    expect(view.pageOptions).toEqual([1, 2, 7]);
    expect(view.moves.previous.window.page).toBe(2);
    expect(view.moves.next.reachable).toBe(false);
    expect(view.moves.last).toMatchObject({
      reachable: true,
      window: { page: 2 },
    });
  });

  it("offers no move past the last page", () => {
    const { moves } = createBar({
      at: "?page=3&size=50",
      page: buildSettledPage({ rows: 20, pageable: countExactly(120) }),
    })();
    expect(moves).toMatchObject({
      first: { reachable: true },
      previous: { reachable: true },
      next: { reachable: false },
      last: { reachable: false },
    });
  });

  it("moves by the tokens a source hands back", () => {
    const { moves } = createBar({
      page: buildSettledPage({
        rows: 50,
        cursors: { next: "n1", previous: null },
      }),
      pagination: FORWARD_CURSORS,
    })();
    expect(moves.next).toMatchObject({
      reachable: true,
      window: { page: 2, cursor: "n1" },
      href: "/machines?page=2&size=50&cursor=n1",
    });
    expect(moves.last.reachable).toBe(false);
  });

  it("offers the sizes it is given, and always the one that applies", () => {
    expect(createBar({})([10, 20]).sizeOptions).toEqual([10, 20, 50]);
  });
});
