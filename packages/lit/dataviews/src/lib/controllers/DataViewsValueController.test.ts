import type { ReactiveController, ReactiveControllerHost } from "lit";
import { describe, expect, it } from "vitest";
import { createTestChannel } from "../../../testing/index.js";
import DataViewsValueController from "./DataViewsValueController.js";

/** A host that counts the updates it is asked for, and runs them by hand. */
const createHost = () => {
  const controllers: ReactiveController[] = [];
  const host = {
    asked: 0,
    addController: (controller: ReactiveController) => {
      controllers.push(controller);
    },
    removeController: () => undefined,
    requestUpdate: () => {
      host.asked += 1;
    },
    updateComplete: Promise.resolve(true),
    connect: () => {
      for (const controller of controllers) controller.hostConnected?.();
    },
    update: () => {
      for (const controller of controllers) controller.hostUpdate?.();
    },
    disconnect: () => {
      for (const controller of controllers) controller.hostDisconnected?.();
    },
  } satisfies ReactiveControllerHost & Record<string, unknown>;
  return host;
};

describe("DataViewsValueController", () => {
  it("reads the channel's value, and what select makes of it", () => {
    const channel = createTestChannel({ count: 2 });
    const host = createHost();
    const whole = new DataViewsValueController(host, () => channel);
    const count = new DataViewsValueController(host, () => channel, {
      select: (value) => value.count,
    });

    expect(whole.value).toEqual({ count: 2 });
    expect(count.value).toBe(2);
  });

  it("is undefined while there is no channel", () => {
    const controller = new DataViewsValueController<number>(
      createHost(),
      () => undefined,
    );

    expect(controller.value).toBeUndefined();
  });

  it("first reads the channel as the host first updates, never as it connects", () => {
    const host = createHost();
    let reads = 0;
    new DataViewsValueController(host, () => {
      reads += 1;
      return createTestChannel(0);
    });

    host.connect();
    expect(reads).toBe(0);

    host.update();
    expect(reads).toBeGreaterThan(0);
  });

  it("updates the host when what it selects changes, and not otherwise", () => {
    const channel = createTestChannel({ count: 2, other: 0 });
    const host = createHost();
    new DataViewsValueController(host, () => channel, {
      select: (value) => value.count,
    });
    host.connect();
    host.update();

    channel.set({ count: 2, other: 1 });
    expect(host.asked).toBe(0);

    channel.set({ count: 3, other: 1 });
    expect(host.asked).toBe(1);
  });

  it("compares the next change with what select read before the last update", () => {
    const channel = createTestChannel(4);
    const host = createHost();
    let divisor = 2;
    new DataViewsValueController(host, () => channel, {
      select: (value) => value % divisor,
    });
    host.connect();
    host.update();

    divisor = 3;
    host.update();
    channel.set(7);

    // 4 % 3 and 7 % 3 are both 1: nothing the host drew has changed.
    expect(host.asked).toBe(0);
  });

  it("updates a host put back in the page only if the value moved meanwhile", async () => {
    const channel = createTestChannel(1);
    const host = createHost();
    new DataViewsValueController(host, () => channel);
    host.connect();
    host.update();

    host.disconnect();
    host.connect();
    await Promise.resolve();
    expect(host.asked).toBe(0);

    host.disconnect();
    channel.set(2);
    host.connect();
    await Promise.resolve();
    expect(host.asked).toBe(1);
  });

  it("stops following once the host leaves the page", () => {
    const channel = createTestChannel(1);
    const host = createHost();
    new DataViewsValueController(host, () => channel);
    host.connect();
    host.update();
    host.disconnect();

    channel.set(2);

    expect(host.asked).toBe(0);
  });
});
