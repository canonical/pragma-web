import { describe, expect, it, vi } from "vitest";
import { buildRowModel, readId } from "../../../testing/index.js";
import { listDisplayEntries } from "../display/index.js";
import createVirtualRows from "./createVirtualRows.js";

type Row = { readonly id: string };

/** Records `r-<from>` onwards. */
const buildRows = (count: number, from = 0): readonly Row[] =>
  Array.from({ length: count }, (_, position) => ({
    id: `r-${from + position}`,
  }));

const spellId = (position: number): string => `record:r-${position}`;

/** Sizes to report for the rows at these positions. */
const sizeRows = (
  positions: readonly number[],
  size: number,
): (readonly [string, number])[] =>
  positions.map((position) => [spellId(position), size]);

/**
 * Virtual rows on a page that draws them as a binding does. The page shows
 * 100px, and holds its scroll within what is drawn, as a browser does.
 */
const createPage = (rows = buildRows(1000), canMeasure = true) => {
  const virtual = createVirtualRows({ estimatedRowHeight: 10, canMeasure });
  /** The rows on the page, each with what lets go of it. */
  const attached = new Map<string, () => void>();
  const sizes = new Map<string, number>();
  let model = buildRowModel({ rows, identify: readId });
  let entries = listDisplayEntries({ rowIds: model.ids, status: null });
  let tracks = "1fr";
  let drawn = virtual.get();
  let scroll = 0;
  let shown = 100;

  /** Scroll as far as the page drawn reaches. */
  const scrollTo = (top: number): void => {
    const height = drawn.rows.reduce(
      (total, { entry, gap }) => total + gap + (sizes.get(entry.id) ?? 10),
      drawn.before + drawn.after,
    );
    scroll = Math.max(0, Math.min(top, height - shown));
  };
  const obey = (top: number | null): void => {
    if (top === null) return;
    scrollTo(top);
    virtual.place(scroll, shown);
  };
  const draw = (): void => {
    do {
      virtual.setEntries(entries);
      drawn = virtual.get();
      const ids = new Set(drawn.rows.map(({ entry }) => entry.id));
      for (const [id, detach] of attached) {
        if (ids.has(id)) continue;
        detach();
        attached.delete(id);
      }
      for (const id of ids) {
        if (!attached.has(id)) attached.set(id, virtual.attach(id));
      }
      scrollTo(scroll);
      obey(virtual.settle({ drawn, model, tracks }));
    } while (virtual.get() !== drawn);
  };
  draw();
  virtual.place(scroll, shown);
  draw();
  const heard = vi.fn();
  virtual.subscribe(heard);

  return {
    virtual,
    heard,
    readScroll: () => scroll,
    /** The mounted rows' positions, first and last. */
    readEnds: () =>
      [drawn.rows.at(0), drawn.rows.at(-1)].map((row) => row?.entry.id),
    /** Every mounted row, measured at one size and one width. */
    sizeMounted: (size: number) =>
      drawn.rows.map(({ entry }) => [entry.id, size] as const),
    scroll: (top: number) => {
      scrollTo(top);
      virtual.place(scroll, shown);
      draw();
    },
    resize: (size: number) => {
      shown = size;
    },
    /** Report sizes, as one resize observer does. */
    report: (
      reported: readonly (readonly [string, number])[],
      width: number | null = 400,
    ) => {
      for (const [id, size] of reported) sizes.set(id, size);
      obey(virtual.measure(reported, width));
      virtual.place(scroll, shown);
      draw();
    },
    load: (next: readonly Row[]) => {
      model = buildRowModel({ rows: next, identify: readId });
      entries = listDisplayEntries({ rowIds: model.ids, status: null });
      draw();
    },
    retrack: (next: string) => {
      tracks = next;
      draw();
    },
  };
};

const FIRST_FIVE = [0, 1, 2, 3, 4];

describe("createVirtualRows", () => {
  it("refuses a height that is not positive", () => {
    expect(() =>
      createVirtualRows({ estimatedRowHeight: 0, canMeasure: true }),
    ).toThrow("must be a positive finite number");
  });

  it("mounts the rows in view and a few past each edge, with the space of the rest", () => {
    const { readEnds, scroll, virtual } = createPage();
    expect(readEnds()).toEqual([spellId(0), spellId(14)]);
    expect(virtual.get()).toMatchObject({ before: 0, after: 9850 });
    scroll(5000);
    expect(readEnds()).toEqual([spellId(496), spellId(514)]);
    expect(virtual.get()).toMatchObject({ before: 4960, after: 4850 });
  });

  it("gives a server every row, the same ones until the entries change", () => {
    const { load, virtual } = createPage(buildRows(30));
    const all = virtual.readAll();
    expect(all).toMatchObject({ before: 0, after: 0, measuring: false });
    expect(all.rows).toHaveLength(30);
    expect(virtual.readAll()).toBe(all);
    load(buildRows(31));
    expect(virtual.readAll().rows).toHaveLength(31);
  });

  it("tells once of what to draw anew, and never of a scroll among the same rows", () => {
    const { heard, scroll, sizeMounted, report, virtual } = createPage();
    scroll(5000);
    report(sizeMounted(10));
    heard.mockClear();
    virtual.place(5003, 100);
    expect(heard).not.toHaveBeenCalled();
    virtual.place(5100, 100);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("tells nobody any more once they unsubscribed", () => {
    const { virtual } = createPage();
    const listener = vi.fn();
    virtual.subscribe(listener)();
    virtual.place(5000, 100);
    expect(listener).not.toHaveBeenCalled();
  });

  it("tells nobody of new entries, which whoever sets them is drawing", () => {
    const { heard, virtual } = createPage();
    const before = virtual.get();
    virtual.setEntries(listDisplayEntries({ rowIds: ["a"], status: null }));
    expect(heard).not.toHaveBeenCalled();
    expect(virtual.get()).not.toBe(before);
    expect(virtual.get().rows).toHaveLength(1);
  });

  it("keeps the row that holds focus mounted, with its neighbours, until it is let go", () => {
    const { heard, scroll, virtual } = createPage();
    virtual.retain(spellId(3));
    scroll(5000);
    const { before, rows } = virtual.get();
    expect(before).toBe(20);
    expect(rows.slice(0, 4).map(({ entry, gap }) => [entry.id, gap])).toEqual([
      [spellId(2), 0],
      [spellId(3), 0],
      [spellId(4), 0],
      [spellId(496), 4910],
    ]);
    heard.mockClear();
    virtual.retain(null);
    expect(heard).toHaveBeenCalledOnce();
    expect(virtual.get().rows.at(0)?.entry.id).toBe(spellId(496));
  });

  describe("measuring", () => {
    it("lasts until each mounted row was measured, and starts again with new ones", () => {
      const { report, scroll, sizeMounted, virtual } = createPage();
      expect(virtual.get().measuring).toBe(true);
      const [first, ...rest] = sizeMounted(10);
      report(rest);
      expect(virtual.get().measuring).toBe(true);
      report(first === undefined ? [] : [first]);
      expect(virtual.get().measuring).toBe(false);
      scroll(5000);
      expect(virtual.get().measuring).toBe(true);
      report(sizeMounted(10));
      expect(virtual.get().measuring).toBe(false);
    });

    it("never starts where nothing can measure", () => {
      const { scroll, virtual } = createPage(buildRows(1000), false);
      scroll(5000);
      expect(virtual.get().measuring).toBe(false);
    });

    it("is over once a correction landed", () => {
      const { report, readScroll, scroll, sizeMounted, virtual } = createPage();
      report(sizeRows(FIRST_FIVE, 20));
      scroll(5000);
      report(sizeMounted(10), 500);
      expect(readScroll()).toBe(4950);
      expect(virtual.get().measuring).toBe(false);
    });
  });

  describe("holding the view still", () => {
    it("scrolls by what a row above it grew", () => {
      const { report, readScroll, scroll } = createPage();
      scroll(5000);
      report([
        [spellId(497), 30],
        [spellId(505), 30],
      ]);
      expect(readScroll()).toBe(5020);
    });

    it("scrolls nowhere for a report of the viewport alone", () => {
      const { report, resize, readScroll, scroll, sizeMounted, virtual } =
        createPage();
      report(sizeRows(FIRST_FIVE, 20));
      scroll(5000);
      resize(200);
      report([], null);
      expect(readScroll()).toBe(5000);
      expect(virtual.get().rows.length).toBeGreaterThan(25);
      // The rows' width is still the one reported last, so another is new.
      report(sizeMounted(10), 500);
      expect(readScroll()).toBe(4950);
    });

    it("forgets the sizes of rows not mounted as the rows' width changes", () => {
      const { report, readScroll, scroll, sizeMounted, virtual } = createPage();
      report(sizeRows(FIRST_FIVE, 20));
      scroll(5000);
      report(sizeMounted(10), 500);
      expect(readScroll()).toBe(4950);
      expect(virtual.get().before).toBe(4910);
    });

    it("forgets them as the tracks change, which wrap cells anew", () => {
      const { report, readScroll, retrack, scroll } = createPage();
      report(sizeRows(FIRST_FIVE, 20));
      scroll(5000);
      retrack("2fr");
      expect(readScroll()).toBe(4950);
    });

    it("forgets the size of a row whose record was replaced", () => {
      const rows = buildRows(1000);
      const { load, report, readScroll, scroll } = createPage(rows);
      report(sizeRows(FIRST_FIVE, 20));
      scroll(5000);
      load(rows.map((row) => (row.id === "r-2" ? { ...row } : row)));
      expect(readScroll()).toBe(4990);
    });

    it("places a viewport that grew in the report that forgot them", () => {
      const { report, resize, readScroll, scroll, sizeMounted, virtual } =
        createPage();
      report(sizeRows(FIRST_FIVE, 5));
      scroll(5000);
      resize(200);
      report(sizeMounted(10), 500);
      expect(readScroll()).toBe(5025);
      // Twenty rows in view, one partly, and four past each edge.
      expect(virtual.get().rows).toHaveLength(29);
    });

    it("scrolls past rows that arrive above it, once", () => {
      const rows = buildRows(1000);
      const { load, readScroll, scroll } = createPage(rows);
      scroll(5000);
      const more = [...buildRows(5, 1000), ...rows];
      load(more);
      expect(readScroll()).toBe(5050);
      load([...more]);
      expect(readScroll()).toBe(5050);
    });

    it("scrolls past all that arrived since the last drawing", () => {
      const rows = buildRows(1000);
      const { load, readScroll, scroll, virtual } = createPage(rows);
      scroll(5000);
      const more = [...buildRows(5, 1000), ...rows];
      // A framework may set entries in a drawing it then throws away.
      virtual.setEntries(
        listDisplayEntries({ rowIds: more.map(readId), status: null }),
      );
      load([...buildRows(5, 2000), ...more]);
      expect(readScroll()).toBe(5100);
    });

    it("shows rows that arrive at the very top", () => {
      const rows = buildRows(1000);
      const { load, readEnds, readScroll } = createPage(rows);
      load([...buildRows(5, 1000), ...rows]);
      expect(readScroll()).toBe(0);
      expect(readEnds().at(0)).toBe(spellId(1000));
    });
  });

  describe("at the end of the page, which cannot scroll further until it is drawn", () => {
    it("holds the view as forgotten sizes grow the page", () => {
      const { report, readScroll, scroll, sizeMounted } = createPage();
      report(sizeRows(FIRST_FIVE, 5));
      scroll(9875);
      report(sizeMounted(10), 500);
      expect(readScroll()).toBe(9900);
    });

    it("holds it as they shrink the page", () => {
      const { report, readScroll, scroll, sizeMounted } = createPage();
      report(sizeRows(FIRST_FIVE, 20));
      scroll(9950);
      report(sizeMounted(10), 500);
      expect(readScroll()).toBe(9900);
    });

    it("holds it as they grow some rows and shrink others", () => {
      const { report, readScroll, scroll, sizeMounted } = createPage();
      report([...sizeRows([0, 1], 20), ...sizeRows([2, 3, 4], 5)]);
      scroll(9905);
      report(sizeMounted(10), 500);
      expect(readScroll()).toBe(9900);
    });

    it("holds it as a mounted row above it shrinks", () => {
      const { report, readScroll, scroll } = createPage();
      scroll(9900);
      report(sizeRows([987], 5));
      expect(readScroll()).toBe(9895);
    });

    it("holds it as a mounted row grows in the same report", () => {
      const { report, readScroll, scroll, sizeMounted } = createPage();
      report(sizeRows(FIRST_FIVE, 5));
      scroll(9875);
      report(
        sizeMounted(10).map(([id, size]) => [
          id,
          id === spellId(987) ? 20 : size,
        ]),
        500,
      );
      expect(readScroll()).toBe(9910);
    });

    it("holds it as new tracks grow the page", () => {
      const { report, readScroll, retrack, scroll } = createPage();
      report(sizeRows(FIRST_FIVE, 5));
      scroll(9875);
      retrack("2fr");
      expect(readScroll()).toBe(9900);
    });

    it("holds it as rows above leave", () => {
      const rows = buildRows(1000);
      const { load, readScroll, scroll } = createPage(rows);
      scroll(9900);
      load(rows.slice(5));
      expect(readScroll()).toBe(9850);
    });

    it("takes no scroll the browser held short until the correction is made again", () => {
      const { report, scroll, sizeMounted, virtual } = createPage();
      report(sizeRows(FIRST_FIVE, 5));
      scroll(9875);
      expect(virtual.measure(sizeMounted(10), 500)).toBe(9900);
      const owed = virtual.get();
      expect(owed.measuring).toBe(true);
      virtual.place(0, 100);
      expect(virtual.get()).toBe(owed);
    });
  });
});
