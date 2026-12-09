import { SelectInput, SwitchInput } from "@canonical/react-ds-global-form";
import { usePreferredTheme } from "@canonical/react-hooks";
import type { ReactElement } from "react";
import { TIERS, useHydrated } from "./preferences.js";
import type { ShellToolbarProps, Tier } from "./types.js";
import "@canonical/react-ds-global-form/dist/esm/index.css";
import "./styles.css";

const componentCssClassName = "shell-toolbar";

const THEMES = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/**
 * The frame's display controls, as Pragma's Storybook toolbar offers them:
 * the baseline grid overlay, the color theme and the product context, and,
 * on a page that declares variants, a Version select that switches between
 * them.
 * They are Pragma's own form inputs, each labelled; one toolbar sits on a
 * page, so their ids are fixed. The theme follows the
 * reader's stored choice once the page has hydrated; until then it shows
 * the system default the server drew.
 */
export default function ShellToolbar({
  baseline,
  onBaselineChange,
  tier,
  onTierChange,
  variants,
  variant,
  onVariantChange,
  className,
}: ShellToolbarProps): ReactElement {
  const theme = usePreferredTheme();
  const hydrated = useHydrated();

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would add a legend and a border for three inline controls
    <div
      aria-label="Display"
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      role="group"
    >
      <span className={`${componentCssClassName}-control`}>
        <SwitchInput
          checked={baseline}
          id={`${componentCssClassName}-baseline`}
          onChange={(event) => onBaselineChange(event.currentTarget.checked)}
        />
        <label htmlFor={`${componentCssClassName}-baseline`}>
          Baseline grid
        </label>
      </span>
      <span className={`${componentCssClassName}-control`}>
        <label htmlFor={`${componentCssClassName}-theme`}>Theme</label>
        <SelectInput
          id={`${componentCssClassName}-theme`}
          onChange={({ currentTarget: { value } }) => {
            if (value === "light" || value === "dark") theme.set(value);
            else theme.reset();
          }}
          options={THEMES}
          value={hydrated && theme.source === "stored" ? theme.value : "system"}
        />
      </span>
      <span className={`${componentCssClassName}-control`}>
        <label htmlFor={`${componentCssClassName}-context`}>Context</label>
        <SelectInput
          id={`${componentCssClassName}-context`}
          onChange={({ currentTarget: { value } }) =>
            onTierChange(value as Tier)
          }
          options={[...TIERS]}
          value={tier}
        />
      </span>
      {variants && variants.length > 0 ? (
        <span className={`${componentCssClassName}-control`}>
          <label htmlFor={`${componentCssClassName}-version`}>Version</label>
          <SelectInput
            id={`${componentCssClassName}-version`}
            onChange={({ currentTarget: { value } }) =>
              onVariantChange?.(value)
            }
            options={variants.map(({ id, label }) => ({ value: id, label }))}
            value={variant ?? variants[0]?.id}
          />
        </span>
      ) : null}
    </div>
  );
}
