import defaultProfile from "./defaultProfile.js";
import type { FrameMeta, Frames, Profile } from "./types.js";

/**
 * Collects the frames of a page: every element with `data-frame`, under its name and under its `data-code`.
 *
 * @param root - Where to look.
 * @param meta - What the page says about frames beyond their own attributes, by id.
 * @param profile - How to tell a frame's shell, and the class that flags a frame as later.
 * @returns The frames by every name they answer to.
 */
export default function collectFrames(
  root: ParentNode,
  meta: FrameMeta[] = [],
  profile: Pick<Profile, "laterClass" | "deviceOf"> = defaultProfile,
): Frames {
  const frames: Frames = {};
  for (const element of root.querySelectorAll<HTMLElement>("[data-frame]")) {
    const id = element.dataset.frame ?? "";
    const said = meta.find((entry) => entry.id === id);
    const frame = {
      id,
      code: element.dataset.code ?? said?.code ?? "",
      view: said?.view ?? "",
      state: element.dataset.state ?? said?.state ?? "",
      later: element.classList.contains(profile.laterClass),
      device: said?.device ?? profile.deviceOf(element),
      html: element.innerHTML,
    };
    frames[id] = frame;
    if (frame.code) frames[frame.code] = frame;
  }
  return frames;
}
