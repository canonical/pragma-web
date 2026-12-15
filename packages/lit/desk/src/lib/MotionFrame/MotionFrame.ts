import {
  checkCasts,
  type ProfileOptions,
  type Scene,
} from "@canonical/motion-control";
import {
  collectFrames,
  mergeProfile,
  Player,
} from "@canonical/motion-control/dom";
import playerStyles from "@canonical/motion-control/style.css?inline";
import { html, nothing, type PropertyValues, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import Frame from "../Frame/Frame.js";
import styles from "./styles.css?inline";
import type { MotionFrameProps } from "./types.js";

const sources = '[data-frame], script[type="application/json"]';

function changesScene(record: MutationRecord) {
  const { target } = record;
  const element = target instanceof Element ? target : target.parentElement;
  if (element?.closest(sources)) return true;
  if (record.type === "attributes")
    return (
      record.attributeName === "data-frame" ||
      (element?.localName === "script" && record.attributeName === "type")
    );
  return [...record.addedNodes, ...record.removedNodes].some(
    (node) =>
      node instanceof Element &&
      (node.matches(sources) || node.querySelector(sources)),
  );
}

/**
 * Plays one motion-control scene over the snapshots inside this frame.
 * Playback starts paused. An invalid scene leaves the source drawings readable.
 *
 * @slot - HTML snapshots named with data-frame and an optional JSON scene.
 * @slot caption - A description that stays visible throughout playback.
 * @slot notes - Additional notes or a transcript.
 */
@customElement("desk-motion-frame")
export default class MotionFrame extends Frame implements MotionFrameProps {
  static styles = [...Frame.styles, unsafeCSS(playerStyles), unsafeCSS(styles)];

  @property({ attribute: false }) scene?: Scene;
  @property({ attribute: false }) profile?: ProfileOptions;
  @property({ type: Boolean }) autoplay = false;
  @state() private error = "";
  @state() private revision = 0;

  private player?: Player;
  private observer?: MutationObserver;
  private fitObserver?: ResizeObserver;
  private visibility?: IntersectionObserver;
  private preference?: MediaQueryList;

  protected get dimensions() {
    const { width, height } = super.dimensions;
    return { width: width ?? 360, height };
  }

  private refresh = () => {
    this.revision++;
  };

  connectedCallback() {
    super.connectedCallback();
    this.preference = globalThis.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );
    this.preference?.addEventListener("change", this.refresh);
    // Only re-read the cast when a drawing or its steps change.
    this.observer = new MutationObserver((records) => {
      if (records.some(changesScene)) this.refresh();
    });
    this.observer.observe(this, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
    });
    if (this.hasUpdated) this.refresh();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.preference?.removeEventListener("change", this.refresh);
    this.observer?.disconnect();
    this.teardown();
  }

  private teardown() {
    this.fitObserver?.disconnect();
    this.visibility?.disconnect();
    this.player?.destroy();
    this.player = undefined;
  }

  protected updated(changed: PropertyValues) {
    super.updated(changed);
    if (!this.isConnected) return;
    if (
      !["revision", "scene", "profile", "autoplay"].some((key) =>
        changed.has(key),
      )
    ) {
      if (changed.has("height") && this.player) this.refit(this.player);
      return;
    }
    this.teardown();
    const into = this.renderRoot.querySelector<HTMLElement>('[part="player"]');
    if (!into) return;
    try {
      const json = this.querySelector(
        ':scope > script[type="application/json"]',
      )?.textContent;
      const scene: Scene | undefined =
        this.scene ?? (json ? JSON.parse(json) : undefined);
      if (!scene) throw new Error("Provide a scene or an inline JSON cast.");
      const profile = mergeProfile(this.profile);
      const frames = collectFrames(this, [], profile);
      const { errors } = checkCasts([scene], Object.keys(frames));
      if (errors.length) throw new Error(errors.join(" "));
      const reducedMotion = this.preference?.matches ?? false;
      // Use the single-figure API. The page-level API changes the document hash and theme classes.
      const player = new Player(
        { ...scene, title: "", about: undefined },
        into,
        {
          profile,
          frames,
          reducedMotion,
          show: {
            title: false,
            caption: scene.steps.some((step) => step.say) && {
              code: false,
              frame: false,
              count: false,
              interaction: false,
            },
          },
        },
      );
      this.player = player;
      const issues = player.audit();
      if (issues.length) throw new Error(issues.join(" "));
      this.error = "";
      player.root.setAttribute("aria-label", scene.title);
      player.screen.inert = true;
      this.watchPlayer(player, into, this.autoplay && !reducedMotion);
    } catch (reason) {
      this.teardown();
      into.replaceChildren();
      this.error =
        reason instanceof Error
          ? reason.message
          : "The scene could not be played.";
    }
  }

  private refit(player: Player) {
    if (this.player !== player) return;
    player.fit();
    player.poseAt(player.clock);
  }

  private watchPlayer(player: Player, into: HTMLElement, start: boolean) {
    let lastWidth = -1;
    this.fitObserver = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width !== lastWidth) {
        lastWidth = entry.contentRect.width;
        this.refit(player);
      }
    });
    this.fitObserver.observe(into);
    void this.ownerDocument.fonts?.ready.then(() => this.refit(player));
    if (!globalThis.IntersectionObserver) {
      if (start) player.play();
      return;
    }
    let pending = start;
    this.visibility = new IntersectionObserver(([entry]) => {
      if (this.player !== player) return;
      if (!entry?.isIntersecting) player.suspend();
      else if (pending) {
        pending = false;
        player.play();
      } else player.resume();
    });
    this.visibility.observe(into);
  }

  protected renderArtwork() {
    return html`<div part="artwork">
      <div part="player"></div>
      ${this.error ? html`<p role="status">${this.error}</p>` : nothing}
      <div ?hidden=${!this.error}><slot></slot></div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "desk-motion-frame": MotionFrame;
  }
}
