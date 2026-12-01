import defaultProfile from "./defaultProfile.js";
import type { Profile, ProfileOptions } from "./types.js";

/**
 * Merges what a page says about its frames into the default profile.
 *
 * @param options - What differs from the default. Shells, scroll selectors and words merge key by key.
 * @returns A whole profile.
 */
export default function mergeProfile(options: ProfileOptions = {}): Profile {
  return {
    ...defaultProfile,
    ...options,
    shells: { ...defaultProfile.shells, ...options.shells },
    scroll: { ...defaultProfile.scroll, ...options.scroll },
    words: { ...defaultProfile.words, ...options.words },
  };
}
