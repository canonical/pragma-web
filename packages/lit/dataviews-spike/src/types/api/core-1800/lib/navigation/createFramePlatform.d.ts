import type { PlatformLocation } from "./types.js";
/**
 * The browser's frame as a platform: its address, a step of its history
 * pushed or replaced, and its subscribers told of each navigation made here
 * and of every `popstate`. The frame is read at each call, so building one
 * where there is no window throws only once it is used.
 *
 * @note Impure by design: reads and moves the browser's history.
 */
export default function createFramePlatform(): PlatformLocation;
