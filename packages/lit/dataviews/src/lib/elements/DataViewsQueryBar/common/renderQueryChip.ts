import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import renderValue from "../../../common/forms/renderValue.js";
import renderIcon from "../../../common/templates/renderIcon.js";
import type { ChipEntry, ChipSegment, QueryChipProps } from "./types.js";

const componentCssClassName = "ds query-chip";
const segmentCssClassName = "ds query-chip-segment";
const entryCssClassName = "ds query-chip-entry";

/** What a part of a chip knows of the chip around it. */
type PartContext = {
  readonly descriptionId: string;
  /** The ids of the other parts' faults, which the first segment speaks. */
  readonly faultIds: readonly string[];
  readonly isRefusedReason: boolean;
  readonly disabled: boolean;
  readonly scripted: boolean;
  /** The attributes of one control of a toolbar, or none outside one. */
  readonly rove: (control: string | undefined) => {
    readonly tabindex: string | typeof nothing;
    readonly control: string | typeof nothing;
  };
};

/** One glyph slot: an error's, or else the operator's mark. */
const renderGlyph = (isFlagged: boolean): TemplateResult =>
  html`<span
    class=${isFlagged ? "glyph error" : "glyph"}
    ?data-fault=${isFlagged}
    aria-hidden="true"
  ></span>`;

const renderSegment = (
  {
    text,
    label,
    condition,
    invalid = false,
    description,
    ...rest
  }: ChipSegment,
  context: PartContext,
): TemplateResult => {
  const isFlagged = invalid || context.isRefusedReason;
  const glyph =
    isFlagged || condition !== undefined ? renderGlyph(isFlagged) : nothing;
  const { onActivate } = rest;
  if (onActivate !== undefined && context.scripted) {
    const descriptionId =
      description === undefined ? undefined : context.descriptionId;
    const { tabindex, control } = context.rove(rest.control);
    return html`<button
        type="button"
        class=${segmentCssClassName}
        data-condition=${condition ?? nothing}
        ?data-invalid=${invalid}
        data-part=${rest.part ?? nothing}
        data-control=${control}
        tabindex=${tabindex}
        aria-label=${label ?? nothing}
        aria-describedby=${
          [descriptionId, ...context.faultIds].filter(Boolean).join(" ") ||
          nothing
        }
        ?disabled=${context.disabled}
        @click=${() => onActivate()}
      >${glyph}<span class="text">${text}</span></button
      >${
        descriptionId === undefined
          ? nothing
          : // Spoken through the button's description only, not twice.
            html`<span id=${descriptionId} hidden>${description}</span>`
      }`;
  }
  // Before scripts run, a button's segment is drawn as plain text.
  return html`<span
    class=${segmentCssClassName}
    data-condition=${condition ?? nothing}
    ?data-invalid=${invalid}
    ?data-disabled=${context.disabled}
    data-part=${rest.part ?? nothing}
    >${glyph}${
      label === undefined
        ? html`<span class="text">${text}</span>`
        : html`<span class="text" aria-hidden="true">${text}</span
            ><span class="assistive">${label}</span>`
    }</span
  >`;
};

const renderEntry = (
  {
    control,
    label,
    value,
    placeholder,
    template,
    formatDescription,
    suffix,
    invalid = false,
    description,
    combobox,
    onInput,
  }: ChipEntry,
  context: PartContext,
): TemplateResult | typeof nothing => {
  // An entry is drawn only once scripts run: without them nothing can parse
  // what is typed.
  if (!context.scripted) {
    return nothing;
  }
  const formatId =
    formatDescription === undefined
      ? undefined
      : `${context.descriptionId}-format`;
  const descriptionId = invalid ? context.descriptionId : undefined;
  const rove = context.rove(control);
  return html`<span class=${entryCssClassName} ?data-invalid=${invalid}
    ><input
      type="text"
      class="input"
      aria-label=${label}
      placeholder=${placeholder ?? nothing}
      aria-invalid=${invalid ? "true" : nothing}
      aria-describedby=${
        // The format in words comes first, then the fault, then the list's.
        [formatId, descriptionId, combobox?.describedBy]
          .filter(Boolean)
          .join(" ") || nothing
      }
      ?disabled=${context.disabled}
      data-control=${rove.control}
      tabindex=${rove.tabindex}
      role=${combobox === undefined ? nothing : "combobox"}
      autocomplete=${combobox === undefined ? nothing : "off"}
      aria-autocomplete=${combobox === undefined ? nothing : "list"}
      aria-expanded=${combobox === undefined ? nothing : String(combobox.expanded)}
      aria-controls=${combobox?.controls ?? nothing}
      aria-activedescendant=${combobox?.activeDescendant ?? nothing}
      style=${
        combobox?.anchorName === undefined
          ? nothing
          : styleMap({ anchorName: combobox.anchorName })
      }
      .value=${renderValue(value)}
      @input=${(event: Event) =>
        onInput((event.target as HTMLInputElement).value)}
      @click=${combobox?.onClick}
    />${
      template === undefined
        ? nothing
        : // What is typed holds its place, so the rest of the template
          // shows after it.
          html`<span class="template" aria-hidden="true"
            ><span class="typed">${value}</span>${template.slice(
              value.length,
            )}</span
          >`
    }${suffix === undefined ? nothing : html`<span class="suffix">${suffix}</span>`}${
      formatId === undefined
        ? nothing
        : html`<span id=${formatId} hidden>${formatDescription}</span>`
    }${
      descriptionId === undefined
        ? nothing
        : html`<span id=${descriptionId} hidden>${description}</span>`
    }</span
  >`;
};

/**
 * A query chip shows one clause as a row of parts that are read together and
 * changed one at a time, such as a field, an operator and a value: a segment
 * for each settled part, and at most one entry for the part being typed. It
 * knows nothing about queries: its host composes the parts and hears which
 * one was activated.
 *
 * @implements ds:global_dataviews.component.query_chip
 *
 * @param props - The chip's parts, its remove control and its place.
 * @returns The chip.
 */
export default function renderQueryChip({
  id,
  label,
  severity,
  unity = "separated",
  disabled = false,
  parts,
  remove,
  control,
  tabStop,
  prefix,
  scripted,
}: QueryChipProps): TemplateResult {
  const isRoving = tabStop !== undefined;
  const segments = parts.filter(
    (part): part is ChipSegment => part.kind === "segment",
  );
  const [first] = segments;
  const isInteractive =
    parts.some((part) => part.kind === "entry") ||
    segments.some((segment) => segment.onActivate !== undefined);
  const isPartFocusable = scripted && isInteractive;
  // A reference speaks a description only from a control that takes focus.
  const isRemoveFocusable =
    remove !== undefined &&
    !disabled &&
    (remove.href !== undefined || scripted);
  const isRefused = severity === "error";
  // From the part's place, not its key, which may hold whitespace an id
  // reference would split on.
  const spellDescriptionId = (part: ChipSegment | ChipEntry): string =>
    `${prefix}-${parts.indexOf(part)}`;
  const isFault = (part: ChipSegment | ChipEntry): boolean =>
    part.invalid === true;
  const faultIds = parts
    .filter((part) => part !== first && isFault(part))
    .map(spellDescriptionId);
  // While no part takes focus, as on a read-only chip or any chip before
  // scripts run, the remove control carries the refused chip's reason and
  // every fault, which no part can speak.
  const removeDescribedBy =
    isPartFocusable || !isRemoveFocusable
      ? ""
      : [
          ...(isRefused && first?.description !== undefined ? [first] : []),
          ...segments.filter(isFault),
        ]
          .filter((part, index, list) => list.indexOf(part) === index)
          .map(spellDescriptionId)
          .join(" ");
  const isReferenced = (part: ChipSegment): boolean =>
    isPartFocusable
      ? !disabled && isFault(part)
      : isRemoveFocusable && (isFault(part) || (isRefused && part === first));
  // In a toolbar one control is the tab stop, and a control with no id of
  // its own is never it; in none, each control is a tab stop of its own.
  const rove: PartContext["rove"] = (one) => ({
    tabindex: isRoving ? (one === tabStop ? "0" : "-1") : nothing,
    control: one ?? nothing,
  });
  const readContext = (part: ChipSegment | ChipEntry): PartContext => ({
    descriptionId: spellDescriptionId(part),
    // Only a first segment that takes focus speaks the faults.
    faultIds: part === first && !disabled ? faultIds : [],
    isRefusedReason: isRefused && part === first,
    disabled,
    scripted,
    rove,
  });
  const removeRove = scripted
    ? rove(remove?.control)
    : { tabindex: nothing, control: remove?.control ?? nothing };
  const removeIcon = renderIcon("close");
  return html`<span
    id=${id ?? nothing}
    ?data-disabled=${disabled}
    data-control=${control ?? nothing}
    class=${[componentCssClassName, severity, unity].filter(Boolean).join(" ")}
    ><span
      class="body"
      role=${isPartFocusable ? "group" : nothing}
      aria-label=${isPartFocusable ? (label ?? nothing) : nothing}
      >${repeat(
        parts,
        ({ key }) => key,
        (part) =>
          part.kind === "segment"
            ? renderSegment(part, readContext(part))
            : renderEntry(part, readContext(part)),
      )}${segments
        // A plain-text segment's description, after the last part, so the
        // clause reads whole first: hidden while a reference speaks it,
        // read in its place while nothing does.
        .filter(
          (segment) =>
            segment.description !== undefined &&
            !(scripted && segment.onActivate !== undefined),
        )
        .map((segment) =>
          isReferenced(segment)
            ? html`<span id=${spellDescriptionId(segment)} hidden
                >${segment.description}</span
              >`
            : html`<span id=${spellDescriptionId(segment)} class="assistive"
                >${segment.description}</span
              >`,
        )}</span
    >${
      remove === undefined
        ? nothing
        : remove.href !== undefined && !disabled
          ? html`<a
              class="remove"
              href=${remove.href}
              aria-label=${remove.label}
              aria-describedby=${removeDescribedBy || nothing}
              data-control=${removeRove.control}
              tabindex=${removeRove.tabindex}
              >${removeIcon}</a
            >`
          : // Inert until scripts run: without an address, only a script
            // removes.
            html`<button
              type="button"
              class="remove"
              aria-label=${remove.label}
              aria-describedby=${removeDescribedBy || nothing}
              data-control=${removeRove.control}
              tabindex=${removeRove.tabindex}
              ?disabled=${disabled || !scripted}
              @click=${remove.onRemove}
              >${removeIcon}</button
            >`
    }</span
  >`;
}
