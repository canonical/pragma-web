import {
  areFieldsEqual,
  createChannel,
  protectChannel,
} from "../observable/index.js";
import { describeError } from "../source/index.js";
import arePresentationsEqual from "./arePresentationsEqual.js";
import { NO_PRESENTATION } from "./constants.js";
import createMemoryPersistor from "./createMemoryPersistor.js";
import createPreferenceLayer from "./createPreferenceLayer.js";
import createPreferenceWriter from "./createPreferenceWriter.js";
import isInPreferenceScope from "./isInPreferenceScope.js";
import spellTargetKey from "./spellTargetKey.js";
import type {
  KeptLayer,
  OwnedPresentation,
  PreferenceScope,
  PreferencesState,
  PresentationConfig,
  ViewPresentation,
} from "./types.js";

/** The two reads the presentation keeps apart: the defaults' and the shown view's. */
type ReadKey = "default" | "view";

/**
 * Create a provider's presentation: the open view's saved arrangement
 * under your changes to it, or your default arrangement with none open,
 * read from the persistor and written behind.
 *
 * @note Impure by design: the presentation holds the layers and the changes
 * gathering to be written; observing subscribes to the persistor.
 */
export default function createPresentation(
  config: PresentationConfig = {},
): OwnedPresentation {
  /** The view a followed link named, whose own changes its arrangement becomes. */
  const linkedView = config.linked?.view ?? null;
  /**
   * The arrangement a followed link carries, drawn over every layer until it
   * has been adopted and its view, or none, is shown.
   */
  let linked: ViewPresentation = config.linked?.presentation ?? NO_PRESENTATION;
  /** The arrangement the link carried when built on, before any clear. */
  const builtOn = linked;
  /** Whether the link's arrangement is the viewer's own change yet. */
  let adopted = config.linked === undefined;
  const opening = config.opening ?? null;
  const { preferences } = config;
  const defaults: KeptLayer = {
    layer: createPreferenceLayer(opening === null ? preferences : undefined),
    target: "default",
  };
  /** Every target's layer, kept for the session, by its store key. */
  const layers = new Map<string, KeptLayer>([["default", defaults]]);
  /** The view whose own layer `own` is, or null while `own` is the defaults. */
  let shown = opening;
  /** The open view's own preferences, or the defaults with none shown. */
  let own: KeptLayer = defaults;
  if (shown !== null) {
    own = {
      layer: createPreferenceLayer(preferences),
      target: { view: shown },
    };
    layers.set(spellTargetKey(own.target), own);
  }
  const store = config.store ?? createMemoryPersistor();
  if (config.store === undefined && preferences !== undefined) {
    // Nobody else keeps them, so the session's store holds them from the
    // start: its first read leaves the table as it was drawn.
    void store.patchPresentation(own.target, preferences);
  }
  /** The arrangement the open view was saved with. */
  let saved: ViewPresentation = NO_PRESENTATION;

  /**
   * The arrangement in force, and the viewer's own layer beneath the link.
   * With no view shown, the saved layer is empty and the own layer is the
   * defaults; with one shown, no default arrangement is drawn beneath it.
   */
  const compose = (): Pick<PreferencesState, "presentation" | "own"> => ({
    presentation: Object.freeze({
      ...saved,
      ...own.layer.values,
      ...linked,
    }),
    // A link not yet adopted is the viewer's own choice already.
    own: Object.freeze({ ...own.layer.values, ...(adopted ? {} : linked) }),
  });
  const state = createChannel<PreferencesState>(
    Object.freeze({ ...compose(), presentationReason: null }),
    { equals: areFieldsEqual },
  );
  /** The latest read of each target. */
  const reads: Record<ReadKey, number> = { default: 0, view: 0 };
  /** Why a target's preferences could not be read, or null. */
  const readFailures: Record<ReadKey, string | null> = {
    default: null,
    view: null,
  };
  let observers = 0;
  /** Stops hearing the store, while something observes. */
  let stopHearing: (() => void) | null = null;

  const writer = createPreferenceWriter({
    store,
    publish,
    forget(target) {
      // The store has no such view: its own layer is dropped, so no
      // report and no retry outlive the view. A layer still shown is let
      // go by the session, which leaves the view it hears is gone.
      layers.delete(spellTargetKey(target));
    },
  });

  /**
   * Publish the arrangement in force and what there is to report; true when
   * anything changed.
   */
  function publish(): boolean {
    const current = state.get();
    const composed = compose();
    let unsaved = false;
    for (const { layer } of layers.values()) {
      if (layer.hasFailed()) {
        unsaved = true;
        break;
      }
    }
    return state.set(
      Object.freeze({
        presentation: arePresentationsEqual(
          composed.presentation,
          current.presentation,
        )
          ? current.presentation
          : composed.presentation,
        own: arePresentationsEqual(composed.own, current.own)
          ? current.own
          : composed.own,
        presentationReason:
          readFailures.default ??
          readFailures.view ??
          (unsaved ? writer.failure : null),
      }),
    );
  }

  /**
   * Read one target into its layer. Only the latest read of a target
   * settles; an earlier one answering late, with a value or a failure, is
   * dropped.
   */
  const readTarget = ({ target, layer }: KeptLayer): void => {
    const key: ReadKey = target === "default" ? "default" : "view";
    const token = ++reads[key];
    const since = writer.flushed;
    const began = writer.changed;
    void store.readPresentation(target).then(
      (read) => {
        if (reads[key] !== token) {
          return;
        }
        layer.settle(read, since, began);
        readFailures[key] = null;
        publish();
      },
      (error: unknown) => {
        if (reads[key] === token) {
          readFailures[key] = describeError(error);
          publish();
        }
      },
    );
  };

  /**
   * Read the shown view's own preferences, if a view is shown. A read is
   * not taken while nothing observes: the first observer reads anyway.
   */
  const readShownView = (): void => {
    if (observers > 0 && shown !== null) {
      readTarget(own);
    }
  };

  /** Read the default arrangement and the shown view's own preferences. */
  const readPreferences = (): void => {
    if (observers > 0) {
      readTarget(defaults);
      readShownView();
    }
  };

  /** The shown view changed: the last view's read still out answers to nobody. */
  const forgetViewRead = (): void => {
    reads.view += 1;
    readFailures.view = null;
  };

  /** A view's own preferences, made when the view is first shown. */
  const findOrCreateLayer = (view: string): KeptLayer => {
    const key = spellTargetKey({ view });
    const kept = layers.get(key);
    if (kept !== undefined) {
      return kept;
    }
    const made: KeptLayer = {
      layer: createPreferenceLayer(),
      target: { view },
    };
    layers.set(key, made);
    return made;
  };

  /**
   * A view's own layer, the defaults' for null, or the one a change is
   * written to now when left out; undefined for a view with none kept.
   */
  const readKept = (view: string | null | undefined): KeptLayer | undefined => {
    if (view === undefined) {
      return own;
    }
    return view === null ? defaults : layers.get(spellTargetKey({ view }));
  };

  /** The keys a kept layer holds in the scopes. */
  const listKeys = (
    kept: KeptLayer | undefined,
    scopes: readonly PreferenceScope[] | undefined,
  ): readonly string[] =>
    Object.keys(kept?.layer.values ?? NO_PRESENTATION).filter((key) =>
      isInPreferenceScope(key, scopes),
    );

  /**
   * The keys a followed link carries in a scope, while they are not adopted
   * yet and its view is the target: the viewer's own choice already.
   */
  const listLinkedKeys = (
    scopes: readonly PreferenceScope[] | undefined,
    view: string | null | undefined,
  ): readonly string[] =>
    !adopted && (view === undefined ? shown : view) === linkedView
      ? Object.keys(linked).filter((key) => isInPreferenceScope(key, scopes))
      : [];

  return {
    state: protectChannel(state),

    listOwnKeys: (scopes, view) => [
      ...new Set([
        ...listKeys(readKept(view), scopes),
        ...listLinkedKeys(scopes, view),
      ]),
    ],

    clear(scopes, view) {
      // A view never shown has a layer from here, so the clear reaches it.
      const kept =
        view === undefined
          ? own
          : view === null
            ? defaults
            : findOrCreateLayer(view);
      const fromKept = listKeys(kept, scopes);
      const fromLink = listLinkedKeys(scopes, view);
      // Until a read settles, the store may hold keys the layer lacks.
      if (fromKept.length > 0 || !kept.layer.settled) {
        writer.clear(kept, scopes);
      }
      if (fromKept.length === 0 && fromLink.length === 0) {
        return false;
      }
      // A link's keys not adopted yet leave with the viewer's own.
      linked = Object.freeze(
        Object.fromEntries(
          Object.entries(linked).filter(([key]) => !fromLink.includes(key)),
        ),
      );
      publish();
      return true;
    },

    observe() {
      observers += 1;
      if (observers === 1) {
        stopHearing = store.subscribe(() => {
          readPreferences();
        });
        if (!adopted) {
          // A followed link is the viewer's own choice: written to the view
          // it named, or the defaults, like any change, before the first
          // read, which then cannot undo it.
          adopted = true;
          writer.persist(
            linkedView === null ? defaults : findOrCreateLayer(linkedView),
            linked,
          );
          if (linkedView === shown) {
            linked = NO_PRESENTATION;
          }
          publish();
        }
        readPreferences();
      }
      let observing = true;
      return () => {
        if (!observing) {
          return;
        }
        observing = false;
        observers -= 1;
        if (observers === 0) {
          // Changes the viewer made are written, even as the last observer
          // goes: a resize committed a moment before unmount is not lost.
          // Heard no more first, so the write's own notice reads nothing
          // for nobody.
          stopHearing?.();
          stopHearing = null;
          writer.flush();
        }
      };
    },

    refresh() {
      for (const kept of layers.values()) {
        writer.resend(kept);
      }
      readPreferences();
    },

    arrange(patch) {
      writer.persist(own, patch);
      return publish();
    },

    show(view) {
      saved = view?.presentation ?? NO_PRESENTATION;
      const id = view?.id ?? null;
      if (id !== shown) {
        shown = id;
        own = id === null ? defaults : findOrCreateLayer(id);
        // Only the view's own preferences are new; the defaults stand, and
        // what the last view's read said is the last view's.
        forgetViewRead();
        readShownView();
      }
      // Adopted, the link is its view's own layer: drawn apart no longer,
      // whether that view is the one shown or another view, or none, is.
      if (adopted) {
        linked = NO_PRESENTATION;
      }
      publish();
    },

    adoptLink({ view, presentation }) {
      if (!adopted) {
        // The link built on, read again, is adopted as the first observer
        // comes; a newer one takes its place.
        if (
          view === linkedView &&
          arePresentationsEqual(presentation, builtOn)
        ) {
          return;
        }
        adopted = true;
        linked = NO_PRESENTATION;
      }
      writer.persist(
        view === null ? defaults : findOrCreateLayer(view),
        presentation,
      );
      publish();
    },
  };
}
