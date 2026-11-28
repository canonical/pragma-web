import {
  DEFAULT_WINDOW,
  EMPTY_SLICE,
  type SourceRequest,
} from "@canonical/dataviews-core";
import { describe, expect, it, vi } from "vitest";
import buildMachine from "./buildMachine.js";
import createWarmingSource from "./createWarmingSource.js";

const request: SourceRequest = {
  requestId: "warming",
  slice: EMPTY_SLICE,
  window: DEFAULT_WINDOW,
  facets: [],
};

const rows = [buildMachine("m-1", "alpha")];

describe("createWarmingSource", () => {
  it("reads nothing and answers no execution until warmed", () => {
    const { source, warm } = createWarmingSource(rows);
    const deliver = vi.fn();
    source.execute(request, deliver);
    expect(source.readDelivery?.(request)).toBeNull();
    expect(deliver).not.toHaveBeenCalled();
    warm();
    expect(deliver).toHaveBeenCalledOnce();
    expect(deliver.mock.calls.at(0)?.at(0)).toMatchObject({
      status: "succeeded",
      page: { rows },
    });
  });

  it("reads and answers at once once warmed", () => {
    const { source, warm } = createWarmingSource(rows);
    warm();
    const deliver = vi.fn();
    source.execute(request, deliver)();
    expect(deliver).toHaveBeenCalledOnce();
    expect(source.readDelivery?.(request)).toMatchObject({ page: { rows } });
  });

  it("answers no execution stopped before it was warmed", () => {
    const { source, warm } = createWarmingSource(rows);
    const stopped = vi.fn();
    const live = vi.fn();
    source.execute(request, stopped)();
    source.execute(request, live);
    warm();
    expect(stopped).not.toHaveBeenCalled();
    expect(live).toHaveBeenCalledOnce();
  });

  it("answers a live execution though another was stopped twice", () => {
    const { source, warm } = createWarmingSource(rows);
    const stop = source.execute(request, vi.fn());
    const live = vi.fn();
    source.execute(request, live);
    stop();
    stop();
    warm();
    expect(live).toHaveBeenCalledOnce();
  });
});
