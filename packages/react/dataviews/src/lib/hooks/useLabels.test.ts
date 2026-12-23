/**
 * The names a part gives its data: the application's labels over the
 * collection's, held at one identity while they name the same, so an
 * inline object costs nothing.
 */

import type { DataViewsLabels } from "@canonical/dataviews-core";
import { machines } from "@canonical/dataviews-core/testing";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import useLabels from "./useLabels.js";

/** The hook mounted over the labels a render hands it. */
const mount = (labels?: DataViewsLabels) =>
  renderHook(
    ({ given }: { readonly given?: DataViewsLabels }) =>
      useLabels(machines, { labels: given }),
    { initialProps: labels === undefined ? {} : { given: labels } },
  );

describe("useLabels", () => {
  it("names the data as the collection does where it is given nothing", () => {
    const { result } = mount();
    expect(result.current.noun).toBeUndefined();
    expect(result.current.readFieldLabel("status")).toBe("status");
  });

  it("names the data by the labels it is given", () => {
    const { result } = mount({
      noun: { singular: "machine", plural: "machines" },
      fields: { status: "État" },
      options: { status: { running: "En marche" } },
    });
    expect(result.current.noun?.plural).toBe("machines");
    expect(result.current.readFieldLabel("status")).toBe("État");
    expect(result.current.readOptionLabel("status", "running")).toBe(
      "En marche",
    );
  });

  it("holds one identity while an inline object names the same", () => {
    const { result, rerender } = mount({
      noun: { singular: "machine", plural: "machines" },
      fields: { status: "État" },
      options: { status: { running: "En marche" } },
    });
    const first = result.current;
    rerender({
      given: {
        noun: { singular: "machine", plural: "machines" },
        fields: { status: "État" },
        options: { status: { running: "En marche" } },
      },
    });
    expect(result.current).toBe(first);
  });

  it("resolves again once a set of labels is dropped", () => {
    const { result, rerender } = mount({ fields: { status: "État" } });
    const first = result.current;
    rerender({ given: { options: { status: { running: "En marche" } } } });
    expect(result.current).not.toBe(first);
    expect(result.current.readFieldLabel("status")).toBe("status");
  });

  it("resolves again once an option's label changes", () => {
    const { result, rerender } = mount({
      options: { status: { running: "En marche" } },
    });
    const first = result.current;
    rerender({ given: { options: { status: { running: "Allumée" } } } });
    expect(result.current).not.toBe(first);
  });

  it("resolves again once another field gains option labels", () => {
    const running = { running: "En marche" };
    const { result, rerender } = mount({ options: { status: running } });
    const first = result.current;
    rerender({
      given: { options: { status: running, kind: { vm: "Machine" } } },
    });
    expect(result.current).not.toBe(first);
  });

  it("resolves again once the noun changes", () => {
    const { result, rerender } = mount({
      noun: { singular: "machine", plural: "machines" },
    });
    const first = result.current;
    rerender({ given: { noun: { singular: "host", plural: "hosts" } } });
    expect(result.current).not.toBe(first);
    expect(result.current.noun?.plural).toBe("hosts");
  });

  it("resolves again once a label changes", () => {
    const { result, rerender } = mount({ fields: { status: "État" } });
    const first = result.current;
    rerender({ given: { fields: { status: "Statut" } } });
    expect(result.current).not.toBe(first);
    expect(result.current.readFieldLabel("status")).toBe("Statut");
  });
});
