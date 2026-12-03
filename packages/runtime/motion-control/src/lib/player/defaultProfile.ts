import type { Profile } from "./types.js";

/**
 * What the player assumes about frames when a page says nothing else: plain shells, typing into an input or an
 * element marked `data-mo-line`, the whole content rolling on a scroll, and nothing staying in place.
 */
const defaultProfile: Profile = {
  shells: {
    phone:
      '<div class="mo-shell mo-shell-phone"><div class="mo-screen"></div></div>',
    wide: '<div class="mo-shell mo-shell-wide"><div class="mo-screen"></div></div>',
  },
  laterClass: "later",
  deviceOf: (frame) => frame.dataset.device ?? "phone",
  settle: () => {},
  line: "[data-mo-line], input, textarea",
  readLine: (line) =>
    line instanceof HTMLInputElement || line instanceof HTMLTextAreaElement
      ? line.value
      : (line.textContent ?? ""),
  writeLine: (line, text) => {
    if (
      line instanceof HTMLInputElement ||
      line instanceof HTMLTextAreaElement
    ) {
      line.value = text;
    } else {
      line.textContent = text;
    }
  },
  slideTarget: (target) => target,
  scroll: { touch: ":scope > *", wheel: ":scope > *" },
  stick: () => undefined,
  onScroll: () => {},
  describe: (frame) => frame.id + (frame.state ? ` · ${frame.state}` : ""),
  laterText: "not in the first version",
  words: {
    play: "Play",
    pause: "Pause",
    back: "Previous frame",
    forward: "Next frame",
    speed: "Speed",
    turn: "Your turn",
    more: "More",
    gif: "Download as GIF",
    loop: "Loop",
    recording: "Recording",
    missing: "No frame named",
    time: { elapsed: "Elapsed", total: "Total", remaining: "Remaining" },
    scene: "Scene",
    clip: "Clip",
  },
};

export default defaultProfile;
