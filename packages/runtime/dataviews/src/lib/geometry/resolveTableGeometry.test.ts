import { describe, expect, it } from "vitest";
import resolveTableGeometry from "./resolveTableGeometry.js";
import type { ColumnSizing, TableGeometryConfig } from "./types.js";

const flex = (maxPx?: number): ColumnSizing => ({
  kind: "flex",
  weight: 1,
  minPx: 100,
  ...(maxPx === undefined ? {} : { maxPx }),
});
const fixed = (px: number) => ({ kind: "fixed", px }) as const;

/** The geometry of columns `a`, `b` and so on, as declared. */
const resolve = (
  sizings: Readonly<Record<string, ColumnSizing>>,
  overrides: Partial<TableGeometryConfig> = {},
) =>
  resolveTableGeometry({
    columns: Object.keys(sizings),
    layout: { declared: sizings, overrides: {} },
    interaction: { status: "idle" },
    available: 600,
    reserved: 0,
    ...overrides,
  });

const resizing = (columnId: string, previewWidth: number) =>
  ({
    status: "resizing",
    columnId,
    originX: 0,
    startWidth: 100,
    previewWidth,
  }) as const;

describe("resolveTableGeometry", () => {
  it("shares what the reserved cells leave", () => {
    expect(resolve({ a: flex(), b: flex() }, { reserved: 100 })).toEqual({
      widths: [250, 250],
      template: "250px 250px",
    });
  });

  it("draws the declared tracks before the table is measured", () => {
    expect(resolve({ a: fixed(80), b: flex() }, { available: null })).toEqual({
      widths: [80, 100],
      template: "80px minmax(100px, 1fr)",
    });
  });

  it("holds each column to its least width where the space is too narrow", () => {
    expect(
      resolve({ a: flex(), b: flex() }, { available: 50, reserved: 80 }).widths,
    ).toEqual([100, 100]);
  });

  it("prefers a width the viewer set to the declared one", () => {
    const declared = { a: flex(), b: flex() };
    expect(
      resolve(declared, {
        layout: { declared, overrides: { a: fixed(120) } },
      }).widths,
    ).toEqual([120, 480]);
  });

  it("gives a flexible last column the space a capped one leaves", () => {
    const zero = { kind: "flex", weight: 0, minPx: 100 } as const;
    expect(resolve({ a: flex(150), b: zero }).widths).toEqual([150, 450]);
    expect(
      resolve({ a: flex(150), b: { ...zero, maxPx: 200 } }).widths,
    ).toEqual([150, 200]);
  });

  it("leaves the space past a fixed last column empty", () => {
    expect(resolve({ a: flex(150), b: fixed(100) }).widths).toEqual([150, 100]);
  });

  it("draws a live preview, the last column following it, and rests the widths", () => {
    const zero = { kind: "flex", weight: 0, minPx: 100 } as const;
    expect(
      resolve({ a: fixed(100), b: zero }, { interaction: resizing("a", 300) }),
    ).toEqual({ widths: [100, 500], template: "300px 300px" });
  });

  it("has no template without columns", () => {
    expect(resolve({})).toEqual({ widths: [], template: null });
  });

  it("throws for a column the layout never declared, even an inherited name", () => {
    expect(() => resolve({}, { columns: ["constructor"] })).toThrow(
      'the layout declares the column "constructor"',
    );
  });
});
