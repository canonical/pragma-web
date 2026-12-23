import {
  createRowScopes,
  readProviderHost,
} from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
} from "@canonical/dataviews-core/testing";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { deliverRows } from "../../../../../../../../testing/index.js";
import useRowName from "./useRowName.js";

/** One delivered machine's channels, each of its fields observed. */
const readChannels = (name = "alpha") => {
  const { provider } = createMachineProvider();
  const host = readProviderHost(provider);
  host.complete(host.refresh(), deliverRows([buildMachine("m-1", name)]));
  const scopes = createRowScopes({
    answer: provider.store.answer.state,
    selection: provider.store.selection.state,
    fields: ["name", "cores"],
  });
  return scopes.readRow("m-1");
};

const applies = () => "applies" as const;

describe("useRowName", () => {
  it("names a row by getRowLabel over its header", () => {
    const channels = readChannels();
    const { result } = renderHook(() =>
      useRowName(channels, "name", applies, {
        getRowLabel: (row) => `machine ${row.id}`,
      }),
    );
    expect(result.current).toEqual({ name: "machine m-1", fromHeader: false });
  });

  it("names a row by its header's text, a number included", () => {
    const channels = readChannels();
    expect(
      renderHook(() => useRowName(channels, "name", applies)).result.current,
    ).toEqual({ name: "alpha", fromHeader: true });
    expect(
      renderHook(() => useRowName(channels, "cores", applies)).result.current,
    ).toEqual({ name: "4", fromHeader: true });
  });

  it("names a row by its header's text, not pointing at a drawn cell", () => {
    const channels = readChannels();
    expect(
      renderHook(() =>
        useRowName(channels, "name", applies, { drawsCell: true }),
      ).result.current,
    ).toEqual({ name: "alpha", fromHeader: false });
  });

  it("names a row by its identity where the header is blank or does not apply", () => {
    expect(
      renderHook(() => useRowName(readChannels(" "), "name", applies)).result
        .current,
    ).toEqual({ name: "m-1", fromHeader: false });
    expect(
      renderHook(() =>
        useRowName(readChannels(), "name", () => "not-applicable"),
      ).result.current,
    ).toEqual({ name: "m-1", fromHeader: false });
    expect(
      renderHook(() => useRowName(readChannels(), null, applies)).result
        .current,
    ).toEqual({ name: "m-1", fromHeader: false });
  });

  it("takes a blank getRowLabel as none given", () => {
    const channels = readChannels();
    const options = { getRowLabel: () => " " };
    expect(
      renderHook(() => useRowName(channels, "name", applies, options)).result
        .current,
    ).toEqual({ name: "alpha", fromHeader: true });
    expect(
      renderHook(() => useRowName(channels, null, applies, options)).result
        .current,
    ).toEqual({ name: "m-1", fromHeader: false });
  });

  it("renders nothing again for a replaced record where no column heads the row", () => {
    const { provider } = createMachineProvider();
    const host = readProviderHost(provider);
    const deliver = () =>
      host.complete(
        host.refresh(),
        deliverRows([buildMachine("m-1", "alpha")]),
      );
    deliver();
    const scopes = createRowScopes({
      answer: provider.store.answer.state,
      selection: provider.store.selection.state,
      fields: ["name"],
    });
    onTestFinished(scopes.observe());
    const channels = scopes.readRow("m-1");
    const before = channels.record.get();
    let renders = 0;
    renderHook(() => {
      renders += 1;
      return useRowName(channels, null, applies);
    });
    renders = 0;
    act(deliver);
    expect(channels.record.get()).not.toBe(before);
    expect(renders).toBe(0);
  });

  it("throws for a header whose field no scope observes", () => {
    const failure = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => failure.mockRestore());
    const channels = readChannels();
    expect(() =>
      renderHook(() => useRowName(channels, "region", applies)),
    ).toThrow('no channel observes the field "region"');
  });
});
