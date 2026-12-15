import {
  ContextualMenu,
  Icon,
  type MenuItem,
} from "@canonical/react-ds-global";
import { type ReactElement, useMemo } from "react";
import { useHydrated } from "./preferences.js";
import type { ToolbarMenuProps } from "./types.js";

const componentCssClassName = "shell-toolbar-menu";
const hiddenCssClassName = "shell-toolbar-hidden";

/**
 * One of the toolbar's choices: a visible label, then Pragma's contextual
 * menu, whose trigger shows the current value. The opened list is Pragma's
 * own menu surface and rows. The menu has no checked state of its own, so
 * the current option carries a check mark and, for screen readers, the word
 * "selected". The trigger's name is the label and the value.
 *
 * The options join the menu once the page has hydrated: the menu opens only
 * with script, and three server-rendered option lists would add enough to
 * the frame for React to stream the page's content after it, behind a
 * fallback, rather than in place (React's 12.8 kB progressive chunk size).
 * The open state is the toolbar's, and while another menu is open this one
 * lists nothing, so a keyboard move in the open menu cannot land here.
 */
export default function ToolbarMenu<TValue extends string>({
  label,
  options,
  value,
  onChange,
  open,
  onOpenChange,
  anotherOpen,
}: ToolbarMenuProps<TValue>): ReactElement {
  const listed = useHydrated() && !anotherOpen;
  const current =
    options.find((option) => option.value === value) ?? options[0];
  const items = useMemo<MenuItem[]>(
    () =>
      (listed ? options : []).map((option) => {
        const checked = option.value === current?.value;
        return {
          key: option.value,
          label: option.label,
          icon: (
            <Icon
              className={`${componentCssClassName}-check`}
              data-checked={checked}
              icon="checkmark"
            />
          ),
          slot: checked ? (
            <span className={hiddenCssClassName}>, selected</span>
          ) : undefined,
        };
      }),
    [listed, options, current],
  );

  return (
    <span className="shell-toolbar-control">
      <span aria-hidden="true">{label}</span>
      <ContextualMenu
        className={componentCssClassName}
        items={items}
        label={label}
        onOpenChange={onOpenChange}
        onSelect={({ key }) => {
          const next = options.find((option) => option.value === key);
          if (next && next.value !== value) onChange(next.value);
        }}
        open={open}
      >
        <span className={hiddenCssClassName}>{`${label}:`}</span>{" "}
        <span className={`${componentCssClassName}-value`}>
          {current?.label}
        </span>
        <Icon
          className={`${componentCssClassName}-chevron`}
          icon="chevron-down"
        />
      </ContextualMenu>
    </span>
  );
}
