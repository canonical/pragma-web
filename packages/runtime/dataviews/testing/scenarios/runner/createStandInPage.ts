import type { StandInPage, StandInPageConfig } from "./types.js";

/**
 * A page that shows what a test says and does nothing: its driver records
 * every act, so a test can read what a case did to it.
 *
 * @note Impure: records the acts in the list it hands back.
 */
export default function createStandInPage({
  controls = [],
  focus = null,
  text = "",
  announcements = [],
}: StandInPageConfig = {}): StandInPage {
  const calls: (readonly unknown[])[] = [];
  /** An act that only records itself. */
  const record =
    (name: string) =>
    (...given: readonly unknown[]): void => {
      calls.push([name, ...given]);
    };
  return {
    calls,
    driver: {
      list: (role) => controls.filter((control) => control.role === role),
      readFocus: () => focus,
      readText: () => text,
      readAnnouncements: () => announcements,
      type: record("type"),
      press: record("press"),
      pressKey: record("pressKey"),
      focus: record("focus"),
      leave: record("leave"),
      resize: record("resize"),
      hydrate: record("hydrate"),
      settle: async () => {},
      dispose: record("dispose"),
    },
  };
}
