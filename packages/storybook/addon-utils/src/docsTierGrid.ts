import type { ChannelEvent } from "storybook/internal/channels";
import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { addons, useEffect, useState } from "storybook/internal/preview-api";
import type {
  Globals,
  GlobalsUpdatedPayload,
  SetGlobalsPayload,
} from "storybook/internal/types";
import { KEY_CONTEXT, KEY_SPACING_BUCKET_BASELINE } from "./constants.js";

const DOCS_STORY_BLOCK = ".sb-story[data-story-block]";
// Inline Story blocks mount inside a div with an ID. The iframe block uses
// an anonymous wrapper directly inside its own Story block.
const DOCS_STORY_FRAME = `#storybook-docs:not([hidden]) ${DOCS_STORY_BLOCK} > div:not([id]) > iframe[id^="iframe--"]`;
const TIER_GRID_REQUEST = "storybook-addon-utils:tier-grid-request";
const TIER_GRID_UPDATED = "storybook-addon-utils:tier-grid-updated";
type PreviewEvent = ChannelEvent & { source?: string };
type GridRequest = CustomEvent<{ globals?: Globals }>;

function isDocsStoryFrame(frame: Element | null, preview: Location): boolean {
  if (!frame?.matches(DOCS_STORY_FRAME)) return false;
  const params = new URLSearchParams(preview.search);
  const storyId = params.get("id");
  const blockId = frame.closest(DOCS_STORY_BLOCK)?.id;
  return (
    !!storyId &&
    frame.ownerDocument.location.pathname === preview.pathname &&
    params.get("viewMode") === "story" &&
    frame.id === `iframe--${storyId}` &&
    (blockId === `story--${storyId}` ||
      blockId === `story--${storyId}--primary`)
  );
}

// Storybook's iframe Docs block loads a separate preview without the Docs
// globals. Notify its own decorator so it can keep using the story's renderer.
export function shareDocsTierGridGlobals(): (() => void) | undefined {
  if (typeof document === "undefined") return undefined;
  const channel = addons.getChannel();
  let current: Globals | undefined;
  let sender: string | undefined;

  function update(globals: Globals): void {
    const pink = globals[KEY_SPACING_BUCKET_BASELINE];
    const context = globals[KEY_CONTEXT];
    if (
      current &&
      current[KEY_SPACING_BUCKET_BASELINE] === pink &&
      current[KEY_CONTEXT] === context
    )
      return;
    current = { [KEY_SPACING_BUCKET_BASELINE]: pink, [KEY_CONTEXT]: context };
    for (const frame of document.querySelectorAll<HTMLIFrameElement>(
      DOCS_STORY_FRAME,
    )) {
      const child = frame.contentDocument;
      if (child && isDocsStoryFrame(frame, child.location)) {
        child.dispatchEvent(
          new CustomEvent(TIER_GRID_UPDATED, { detail: current }),
        );
      }
    }
  }

  const provide = (event: Event) => {
    const frame = event.target;
    if (
      frame instanceof HTMLIFrameElement &&
      frame.contentDocument &&
      isDocsStoryFrame(frame, frame.contentDocument.location)
    )
      (event as GridRequest).detail.globals = current;
  };
  function initialize(this: PreviewEvent, { globals }: SetGlobalsPayload) {
    // The initial local event runs before any Docs blocks mount. Transported
    // events from those blocks must not update this preview's cached globals.
    if (this.source || (sender && this.from !== sender)) return;
    sender = this.from;
    update(globals);
  }
  function onChange(
    this: PreviewEvent,
    { userGlobals }: GlobalsUpdatedPayload,
  ) {
    if (!this.source && this.from === sender) update(userGlobals);
  }

  channel.on(SET_GLOBALS, initialize);
  channel.on(GLOBALS_UPDATED, onChange);
  document.addEventListener(TIER_GRID_REQUEST, provide);
  return () => {
    channel.off(SET_GLOBALS, initialize);
    channel.off(GLOBALS_UPDATED, onChange);
    document.removeEventListener(TIER_GRID_REQUEST, provide);
  };
}

function docsStoryFrame(): Element | undefined {
  if (typeof window === "undefined") return undefined;
  const frame = window.frameElement;
  return frame && isDocsStoryFrame(frame, window.location) ? frame : undefined;
}

function requestTierGridGlobals(frame: Element): Globals | undefined {
  const request: GridRequest = new CustomEvent(TIER_GRID_REQUEST, {
    bubbles: true,
    detail: {},
  });
  frame.dispatchEvent(request);
  return request.detail.globals;
}

export function useDocsTierGridGlobals(): Globals | undefined {
  const frame = docsStoryFrame();
  const [globals, setGlobals] = useState(() =>
    frame ? requestTierGridGlobals(frame) : undefined,
  );
  useEffect(() => {
    if (!frame) return;
    const onChange = (event: Event) =>
      setGlobals((event as CustomEvent<Globals>).detail);
    document.addEventListener(TIER_GRID_UPDATED, onChange);
    return () => document.removeEventListener(TIER_GRID_UPDATED, onChange);
  }, [frame]);
  return globals;
}
