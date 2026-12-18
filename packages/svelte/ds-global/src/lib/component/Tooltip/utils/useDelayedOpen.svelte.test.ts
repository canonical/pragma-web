import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChainingManager } from "./ChainingManager.js";
import { useDelayedOpen } from "./useDelayedOpen.svelte.js";

describe("useDelayedOpen", () => {
  let chainingManager: ChainingManager;
  let destroy: (() => void) | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    chainingManager = new ChainingManager();
  });

  afterEach(() => {
    destroy?.();
    destroy = undefined;
    vi.useRealTimers();
  });

  it.each([false, true])("returns the initial open state: %s", (open) => {
    destroy = $effect.root(() => {
      const { getDelayedOpen } = useDelayedOpen(
        () => open,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      expect(getDelayedOpen()).toBe(open);
    });
    flushSync();
    expect(chainingManager.chaining).toBe(open);
  });

  it("opens and closes after their respective delays", () => {
    let open = $state(false);
    destroy = $effect.root(() => {
      const { getDelayedOpen } = useDelayedOpen(
        () => open,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      open = true;
      flushSync();

      vi.advanceTimersByTime(499);
      expect(getDelayedOpen()).toBe(false);
      expect(chainingManager.chaining).toBe(false);
      vi.advanceTimersByTime(1);
      flushSync();
      expect(getDelayedOpen()).toBe(true);
      expect(chainingManager.chaining).toBe(true);

      open = false;
      flushSync();
      vi.advanceTimersByTime(499);
      expect(getDelayedOpen()).toBe(true);
      vi.advanceTimersByTime(1);
      flushSync();
      expect(getDelayedOpen()).toBe(false);
      expect(chainingManager.chaining).toBe(false);
    });
  });

  it("calls onShow and onHide after their respective delays", () => {
    let open = $state(false);
    const onShow = vi.fn();
    const onHide = vi.fn();
    destroy = $effect.root(() => {
      useDelayedOpen(
        () => open,
        () => 100,
        () => 100,
        chainingManager,
        () => onShow,
        () => onHide,
      );
      open = true;
      flushSync();

      expect(onShow).not.toHaveBeenCalled();
      vi.advanceTimersByTime(99);
      expect(onShow).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      flushSync();
      expect(onShow).toHaveBeenCalledTimes(1);
      expect(onHide).not.toHaveBeenCalled();

      open = false;
      flushSync();
      expect(onHide).not.toHaveBeenCalled();
      vi.advanceTimersByTime(99);
      expect(onHide).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      flushSync();
      expect(onHide).toHaveBeenCalledTimes(1);
    });
  });

  it("does not call onHide when closed before the activation delay", () => {
    let open = $state(false);
    const onShow = vi.fn();
    const onHide = vi.fn();
    destroy = $effect.root(() => {
      useDelayedOpen(
        () => open,
        () => 100,
        () => 100,
        chainingManager,
        () => onShow,
        () => onHide,
      );
      open = true;
      flushSync();
      vi.advanceTimersByTime(99);

      open = false;
      flushSync();
      vi.advanceTimersByTime(1000);
      flushSync();

      expect(onShow).not.toHaveBeenCalled();
      expect(onHide).not.toHaveBeenCalled();
    });
  });

  it("does not call onShow again when trigger is entered again during deactivation cooldown", () => {
    let open = $state(false);
    const onShow = vi.fn();
    const onHide = vi.fn();
    destroy = $effect.root(() => {
      const { getDelayedOpen } = useDelayedOpen(
        () => open,
        () => 100,
        () => 100,
        chainingManager,
        () => onShow,
        () => onHide,
      );
      open = true;
      flushSync();
      vi.advanceTimersByTime(100);
      flushSync();
      expect(getDelayedOpen()).toBe(true);
      expect(onShow).toHaveBeenCalledTimes(1);

      open = false;
      flushSync();
      vi.advanceTimersByTime(99);
      expect(getDelayedOpen()).toBe(true);

      open = true;
      flushSync();
      vi.advanceTimersByTime(100);
      flushSync();
      expect(getDelayedOpen()).toBe(true);
      expect(chainingManager.chaining).toBe(true);
      expect(onShow).toHaveBeenCalledTimes(1);
      expect(onHide).not.toHaveBeenCalled();

      open = false;
      flushSync();
      vi.advanceTimersByTime(100);
      flushSync();
      expect(getDelayedOpen()).toBe(false);
      expect(onHide).toHaveBeenCalledTimes(1);
    });
  });

  it("dismisses the previous tooltip immediately and allows it to reopen", () => {
    let firstOpen = $state(false);
    let secondOpen = $state(false);
    destroy = $effect.root(() => {
      const {
        getDelayedOpen: getFirst,
        getSkipExitTransition: getFirstSkipExitTransition,
      } = useDelayedOpen(
        () => firstOpen,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      const { getDelayedOpen: getSecond } = useDelayedOpen(
        () => secondOpen,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      firstOpen = true;
      flushSync();
      vi.advanceTimersByTime(500);
      flushSync();
      expect(getFirst()).toBe(true);
      expect(getFirstSkipExitTransition()).toBe(false);
      vi.advanceTimersByTime(1000);

      secondOpen = true;
      flushSync();
      expect(getSecond()).toBe(true);
      expect(getFirst()).toBe(false);
      expect(getFirstSkipExitTransition()).toBe(true);
      firstOpen = false;
      secondOpen = false;
      flushSync();
      vi.advanceTimersByTime(499);
      expect(chainingManager.chaining).toBe(true);
      firstOpen = true;
      flushSync();
      expect(getFirst()).toBe(true);
      expect(getFirstSkipExitTransition()).toBe(false);
      expect(getSecond()).toBe(false);
      expect(chainingManager.chaining).toBe(true);
      firstOpen = false;
      flushSync();
      vi.advanceTimersByTime(500);
      flushSync();
      expect(chainingManager.chaining).toBe(false);
    });
  });

  it("opens the next tooltip immediately while the previous one is closing", () => {
    let firstOpen = $state(true);
    let secondOpen = $state(false);
    const onShow = vi.fn();
    destroy = $effect.root(() => {
      const { getDelayedOpen: getFirst } = useDelayedOpen(
        () => firstOpen,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      const { getDelayedOpen: getSecond } = useDelayedOpen(
        () => secondOpen,
        () => 500,
        () => 500,
        chainingManager,
        () => onShow,
        () => undefined,
      );
      flushSync();
      firstOpen = false;
      flushSync();
      vi.advanceTimersByTime(499);
      flushSync();
      expect(getFirst()).toBe(true);
      expect(chainingManager.chaining).toBe(true);

      secondOpen = true;
      flushSync();
      expect(getFirst()).toBe(false);
      expect(getSecond()).toBe(true);
      expect(chainingManager.chaining).toBe(true);
      expect(onShow).toHaveBeenCalledTimes(1);

      secondOpen = false;
      flushSync();
      vi.advanceTimersByTime(500);
      flushSync();
      expect(getSecond()).toBe(false);
      expect(chainingManager.chaining).toBe(false);
    });
  });

  it("cancels the previous tooltip's pending close when another tooltip opens", () => {
    let firstOpen = $state(true);
    let secondOpen = $state(false);
    destroy = $effect.root(() => {
      const { getDelayedOpen: getFirst } = useDelayedOpen(
        () => firstOpen,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      const { getDelayedOpen: getSecond } = useDelayedOpen(
        () => secondOpen,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      flushSync();
      firstOpen = false;
      flushSync();
      expect(vi.getTimerCount()).toBe(1);
      secondOpen = true;
      flushSync();
      expect(getFirst()).toBe(false);
      expect(getSecond()).toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("cancels a pending opening without enabling chaining", () => {
    let open = $state(false);
    destroy = $effect.root(() => {
      const { getDelayedOpen } = useDelayedOpen(
        () => open,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      open = true;
      flushSync();
      vi.advanceTimersByTime(499);
      open = false;
      flushSync();
      vi.advanceTimersByTime(1000);
      expect(getDelayedOpen()).toBe(false);
      expect(chainingManager.chaining).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("applies delay changes only to the next opening", () => {
    let open = $state(false);
    let delay = $state(500);
    destroy = $effect.root(() => {
      const { getDelayedOpen } = useDelayedOpen(
        () => open,
        () => delay,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
      open = true;
      flushSync();
      vi.advanceTimersByTime(100);
      delay = 1000;
      flushSync();
      vi.advanceTimersByTime(400);
      flushSync();
      expect(getDelayedOpen()).toBe(true);

      open = false;
      flushSync();
      vi.advanceTimersByTime(500);
      flushSync();
      vi.advanceTimersByTime(350);
      open = true;
      flushSync();
      vi.advanceTimersByTime(999);
      expect(getDelayedOpen()).toBe(false);
      vi.advanceTimersByTime(1);
      flushSync();
      expect(getDelayedOpen()).toBe(true);
    });
  });

  it("releases its registration when destroyed while visible", () => {
    destroy = $effect.root(() => {
      useDelayedOpen(
        () => true,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
    });
    flushSync();
    expect(chainingManager.chaining).toBe(true);
    destroy();
    destroy = undefined;
    expect(chainingManager.chaining).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels its opening timer when destroyed before becoming visible", () => {
    let open = $state(false);
    destroy = $effect.root(() => {
      useDelayedOpen(
        () => open,
        () => 500,
        () => 500,
        chainingManager,
        () => undefined,
        () => undefined,
      );
    });
    open = true;
    flushSync();
    destroy();
    destroy = undefined;
    vi.advanceTimersByTime(1000);
    expect(chainingManager.chaining).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});
