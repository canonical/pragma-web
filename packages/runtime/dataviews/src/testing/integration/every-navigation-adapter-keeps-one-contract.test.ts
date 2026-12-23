/**
 * Every navigation adapter a provider writes carries parameters in one way:
 * a read is fresh and keeps repeated ones, a navigation lands as spelled
 * before its listeners hear it, once each, and a released listener hears no
 * more. A server's adapter only reads.
 */

import { createMemoryAdapter } from "@canonical/router-core";
import { describe, expect, it, vi } from "vitest";
import {
  createMemoryNavigation,
  createRequestNavigation,
  createWindowNavigation,
  type NavigationAdapter,
} from "../../lib/navigation/index.js";

const PARAMS = "status=failed&status=ready&q=a+b";

/** The adapters over somewhere to go, standing on `PARAMS`. */
const WRITABLE = [
  ["memory", () => createMemoryNavigation({ params: PARAMS })],
  [
    "the address, through a router's platform",
    () => {
      const platform = createMemoryAdapter();
      platform.navigate(`/machines?${PARAMS}`);
      return createWindowNavigation({ platform });
    },
  ],
] as const satisfies readonly (readonly [string, () => NavigationAdapter])[];

const READABLE = [
  ...WRITABLE,
  [
    "a server's request",
    () =>
      createRequestNavigation({
        url: `https://example.test/machines?${PARAMS}`,
      }),
  ],
] as const satisfies readonly (readonly [string, () => NavigationAdapter])[];

describe("every navigation adapter keeps one contract", () => {
  it.each(READABLE)(
    "reads a fresh copy over %s, repeated parameters intact",
    (_name, createNavigation) => {
      const navigation = createNavigation();
      expect(navigation.read().toString()).toBe(PARAMS);
      navigation.read().delete("status");
      expect(navigation.read().getAll("status")).toEqual(["failed", "ready"]);
    },
  );

  describe.each(WRITABLE)("over %s", (_name, createNavigation) => {
    it.each(["push", "replace"] as const)(
      "lands a %s as spelled, then tells each listener once",
      (history) => {
        const navigation = createNavigation();
        const heard: string[] = [];
        const release = navigation.subscribe(() => {
          heard.push(navigation.read().toString());
        });
        navigation.navigate(new URLSearchParams("sort=b&sort=a"), {
          history,
          keepsQuery: false,
        });
        expect(navigation.read().toString()).toBe("sort=b&sort=a");
        expect(heard).toEqual(["sort=b&sort=a"]);
        release();
      },
    );

    it("tells a released listener nothing, and the others still", () => {
      const navigation = createNavigation();
      const released = vi.fn();
      const listening = vi.fn();
      navigation.subscribe(released)();
      const release = navigation.subscribe(listening);
      navigation.navigate(new URLSearchParams("q=c"), {
        history: "push",
        keepsQuery: false,
      });
      expect(released).not.toHaveBeenCalled();
      expect(listening).toHaveBeenCalledTimes(1);
      release();
    });
  });
});
