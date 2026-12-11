import { SwitchInput } from "@canonical/react-ds-global-form";
import { usePreferredTheme } from "@canonical/react-hooks";
import { type ReactElement, useMemo, useState } from "react";
import { TIERS, useHydrated } from "./preferences.js";
import ToolbarMenu from "./ToolbarMenu.js";
import type { ShellToolbarProps, ToolbarMenuOption } from "./types.js";
import "@canonical/react-ds-global-form/dist/esm/index.css";
import "./styles.css";

const componentCssClassName = "shell-toolbar";

type Theme = "system" | "light" | "dark";

const THEMES: readonly ToolbarMenuOption<Theme>[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/**
 * The frame's display controls, as Pragma's Storybook toolbar offers them:
 * the baseline grid overlay, the color theme and the product context, and,
 * on a page that declares variants, a Version menu that switches between
 * them.
 * The switch is Pragma's form input; each choice is a Pragma contextual
 * menu whose trigger shows its current value. One toolbar sits on a page,
 * so the switch's id is fixed. One menu is open at a time; a new page
 * closes it. The theme follows the reader's stored choice
 * once the page has hydrated; until then it shows the system default the
 * server drew.
 */
export default function ShellToolbar({
  baseline,
  onBaselineChange,
  tier,
  onTierChange,
  variants,
  variant,
  onVariantChange,
  page,
  className,
}: ShellToolbarProps): ReactElement {
  const theme = usePreferredTheme();
  const hydrated = useHydrated();
  const versions = useMemo(
    () => variants?.map(({ id, label }) => ({ value: id, label })) ?? [],
    [variants],
  );
  // One menu is open at a time, and only on the page it was opened on.
  const [opened, setOpened] = useState<{
    readonly menu: string;
    readonly page?: string;
  } | null>(null);
  const openMenu = opened?.page === page ? opened?.menu : undefined;
  const menuState = (menu: string) => ({
    open: openMenu === menu,
    anotherOpen: openMenu !== undefined && openMenu !== menu,
    onOpenChange: (open: boolean) =>
      setOpened((current) =>
        open ? { menu, page } : current?.menu === menu ? null : current,
      ),
  });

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
      <ToolbarMenu
        {...menuState("Theme")}
        label="Theme"
        onChange={(value) => {
          if (value === "system") theme.reset();
          else theme.set(value);
        }}
        options={THEMES}
        value={hydrated && theme.source === "stored" ? theme.value : "system"}
      />
      <ToolbarMenu
        {...menuState("Context")}
        label="Context"
        onChange={onTierChange}
        options={TIERS}
        value={tier}
      />
      {versions.length > 0 ? (
        <ToolbarMenu
          {...menuState("Version")}
          label="Version"
          onChange={(id) => onVariantChange?.(id)}
          options={versions}
          value={variant ?? versions[0]?.value ?? ""}
        />
      ) : null}
    </div>
  );
}
