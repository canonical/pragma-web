import installFakeClock from "../installFakeClock.js";

/**
 * Fake the announcer's timers for the running test.
 *
 * @note Impure: fakes the timers until the running test finishes.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function fakeAnnouncerClock(): void {
  installFakeClock(["setTimeout", "clearTimeout"]);
}
