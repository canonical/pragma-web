import {
  BookIcon,
  ComponentIcon,
  ContrastIcon,
  GridIcon,
  OutlineIcon,
  RulerIcon,
} from "@storybook/icons";
import { createElement, type FC, memo, useCallback, useEffect } from "react";
import { Select, ToggleButton } from "storybook/internal/components";
import {
  type API,
  useGlobals,
  useParameter,
  useStorybookState,
} from "storybook/manager-api";
import {
  ADDON_ID,
  CONTEXT_MODES,
  type ContextMode,
  DEFAULT_CONTEXT,
  DEFAULT_DENSITY,
  DENSITY_MODES,
  type DensityMode,
  GRID_MODES,
  type GridMode,
  KEY_BASELINE,
  KEY_CONTEXT,
  KEY_DENSITY,
  KEY_GRID,
  KEY_OUTLINES,
  KEY_SCHEME,
  KEY_SPACING_BUCKET_ALL_TIERS,
  KEY_SPACING_BUCKET_BANDS,
  KEY_SPACING_BUCKET_BASELINE,
  SCHEME_MODES,
  type SchemeMode,
} from "../constants.js";

const gridOptions = GRID_MODES.map((mode) => ({
  value: mode,
  title: {
    none: "Off",
    intrinsic: "Intrinsic",
    responsive: "Responsive",
    showcase: "Showcase",
  }[mode],
}));

const schemeOptions = SCHEME_MODES.map((mode) => ({
  value: mode,
  title: { none: "System", light: "Light", dark: "Dark" }[mode],
}));

const densityOptions = DENSITY_MODES.map((mode) => ({
  value: mode,
  title: { comfortable: "Comfortable", dense: "Dense" }[mode],
}));

const contextOptions = CONTEXT_MODES.map((mode) => ({
  value: mode,
  title: { app: "Apps", site: "Sites", docs: "Docs" }[mode],
}));

export const Tool: FC<{ api: API }> = memo(function UtilsToolbar({ api }) {
  const [globals, updateGlobals] = useGlobals();
  const { viewMode } = useStorybookState();

  // Read story-level parameter defaults
  const paramGrid = useParameter<GridMode>(KEY_GRID);
  const paramScheme = useParameter<SchemeMode>(KEY_SCHEME);
  const paramDensity = useParameter<DensityMode>(KEY_DENSITY);
  const paramContext = useParameter<ContextMode>(KEY_CONTEXT);
  const paramBaseline = useParameter<boolean>(KEY_BASELINE);
  const paramOutlines = useParameter<boolean>(KEY_OUTLINES);
  const hasBucketMeasurements = useParameter<boolean>(
    KEY_SPACING_BUCKET_BASELINE,
    false,
  );
  const tierBaseline = globals[KEY_SPACING_BUCKET_BASELINE] === true;
  const bucketBands = globals[KEY_SPACING_BUCKET_BANDS] !== false;
  const bucketAllTiers = globals[KEY_SPACING_BUCKET_ALL_TIERS] === true;

  // undefined = user hasn't touched → fall back to story parameter
  // any string (including "none") = user explicitly chose
  const rawGrid = globals[KEY_GRID] as GridMode | undefined;
  const rawScheme = globals[KEY_SCHEME] as SchemeMode | undefined;
  const rawDensity = globals[KEY_DENSITY] as DensityMode | undefined;
  const rawContext = globals[KEY_CONTEXT] as ContextMode | undefined;
  const gridMode: GridMode =
    rawGrid !== undefined ? rawGrid : (paramGrid ?? "none");
  const scheme: SchemeMode =
    rawScheme !== undefined ? rawScheme : (paramScheme ?? "none");
  const density: DensityMode =
    rawDensity !== undefined ? rawDensity : (paramDensity ?? DEFAULT_DENSITY);
  const surface: ContextMode =
    rawContext !== undefined ? rawContext : (paramContext ?? DEFAULT_CONTEXT);

  // Resolve like grid/scheme: an explicit global wins; otherwise fall back to the
  // story parameter (so `parameters: { baseline: true }` keeps the toggle in sync),
  // then to off. Reading globals alone left the UI out of step with a
  // parameter-enabled overlay and needed two clicks to turn off.
  const rawBaseline = globals[KEY_BASELINE] as boolean | undefined;
  const rawOutlines = globals[KEY_OUTLINES] as boolean | undefined;
  const baseline: boolean =
    rawBaseline !== undefined ? rawBaseline : (paramBaseline ?? false);
  const outlines: boolean =
    rawOutlines !== undefined ? rawOutlines : (paramOutlines ?? false);

  const setGrid = useCallback(
    (mode: GridMode) => updateGlobals({ [KEY_GRID]: mode }),
    [updateGlobals],
  );

  const setScheme = useCallback(
    (mode: SchemeMode) => updateGlobals({ [KEY_SCHEME]: mode }),
    [updateGlobals],
  );

  const setDensity = useCallback(
    (mode: DensityMode) => updateGlobals({ [KEY_DENSITY]: mode }),
    [updateGlobals],
  );

  const setContext = useCallback(
    (mode: ContextMode) =>
      updateGlobals({
        [KEY_CONTEXT]: mode,
        ...(hasBucketMeasurements
          ? { [KEY_SPACING_BUCKET_ALL_TIERS]: false }
          : {}),
      }),
    [hasBucketMeasurements, updateGlobals],
  );

  const toggleBaseline = useCallback(
    () => updateGlobals({ [KEY_BASELINE]: !baseline }),
    [baseline, updateGlobals],
  );

  const toggleOutlines = useCallback(
    () => updateGlobals({ [KEY_OUTLINES]: !outlines }),
    [outlines, updateGlobals],
  );

  // Keyboard shortcuts — cycle through modes
  const cycleGrid = useCallback(() => {
    const next =
      GRID_MODES[(GRID_MODES.indexOf(gridMode) + 1) % GRID_MODES.length];
    setGrid(next);
  }, [gridMode, setGrid]);

  const cycleScheme = useCallback(() => {
    const next =
      SCHEME_MODES[(SCHEME_MODES.indexOf(scheme) + 1) % SCHEME_MODES.length];
    setScheme(next);
  }, [scheme, setScheme]);

  useEffect(() => {
    api.setAddonShortcut(ADDON_ID, {
      label: "Cycle grid mode",
      defaultShortcut: ["G"],
      actionName: "CycleGrid",
      showInMenu: false,
      action: cycleGrid,
    });
  }, [api, cycleGrid]);

  useEffect(() => {
    api.setAddonShortcut(`${ADDON_ID}/scheme`, {
      label: "Cycle color scheme",
      defaultShortcut: ["S"],
      actionName: "CycleScheme",
      showInMenu: false,
      action: cycleScheme,
    });
  }, [api, cycleScheme]);

  useEffect(() => {
    api.setAddonShortcut(`${ADDON_ID}/baseline`, {
      label: "Toggle baseline grid",
      defaultShortcut: ["B"],
      actionName: "ToggleBaseline",
      showInMenu: false,
      action: toggleBaseline,
    });
  }, [api, toggleBaseline]);

  useEffect(() => {
    api.setAddonShortcut(`${ADDON_ID}/outlines`, {
      label: "Toggle debug outlines",
      defaultShortcut: ["O"],
      actionName: "ToggleOutlines",
      showInMenu: false,
      action: toggleOutlines,
    });
  }, [api, toggleOutlines]);

  const tierGridToggle = createElement(
    ToggleButton,
    {
      variant: "ghost",
      title: "Toggle pink tier baseline grid",
      "aria-label": "Toggle pink tier baseline grid",
      pressed: tierBaseline,
      onClick: () =>
        updateGlobals({ [KEY_SPACING_BUCKET_BASELINE]: !tierBaseline }),
      size: "small",
    },
    createElement(RulerIcon),
  );

  if (viewMode === "docs") return tierGridToggle;

  return createElement(
    "div",
    { style: { display: "flex", alignItems: "center", gap: 2 } },

    // Grid select (same component as viewport selector)
    createElement(
      Select,
      {
        ariaLabel: "Grid layout mode",
        tooltip: "Grid layout",
        icon: createElement(GridIcon),
        defaultOptions: gridMode,
        options: gridOptions,
        onSelect: (value) => setGrid(value as GridMode),
      },
      gridMode !== "none"
        ? gridOptions.find((o) => o.value === gridMode)?.title
        : null,
    ),

    // Scheme select
    createElement(
      Select,
      {
        ariaLabel: "Color scheme",
        tooltip: "Color scheme",
        icon: createElement(ContrastIcon),
        defaultOptions: scheme,
        options: schemeOptions,
        onSelect: (value) => setScheme(value as SchemeMode),
      },
      scheme !== "none"
        ? schemeOptions.find((o) => o.value === scheme)?.title
        : null,
    ),

    // Context (surface) select — picks the surface (apps / sites / docs);
    // composes with Density, which picks the tightness within that surface.
    createElement(
      Select,
      {
        ariaLabel: "Context",
        tooltip: "Context (surface)",
        icon: createElement(BookIcon),
        defaultOptions: surface,
        options: contextOptions,
        onSelect: (value) => setContext(value as ContextMode),
      },
      contextOptions.find((o) => o.value === surface)?.title,
    ),

    // Density select
    createElement(
      Select,
      {
        ariaLabel: "Density",
        tooltip: "Density",
        icon: createElement(ComponentIcon),
        defaultOptions: density,
        options: densityOptions,
        onSelect: (value) => setDensity(value as DensityMode),
      },
      densityOptions.find((o) => o.value === density)?.title,
    ),

    // Baseline toggle
    createElement(
      ToggleButton,
      {
        variant: "ghost",
        title: "Toggle baseline grid",
        pressed: baseline,
        onClick: toggleBaseline,
        size: "small",
      },
      createElement(RulerIcon),
    ),

    tierGridToggle,

    hasBucketMeasurements &&
      createElement(
        ToggleButton,
        {
          variant: "ghost",
          title: "Measurement bands",
          "aria-label": "Measurement bands",
          pressed: bucketBands,
          onClick: () =>
            updateGlobals({ [KEY_SPACING_BUCKET_BANDS]: !bucketBands }),
          size: "small",
        },
        createElement(OutlineIcon),
      ),

    hasBucketMeasurements &&
      createElement(
        ToggleButton,
        {
          variant: "ghost",
          title: "Compare all tiers",
          "aria-label": "Compare all tiers",
          pressed: bucketAllTiers,
          onClick: () =>
            updateGlobals({ [KEY_SPACING_BUCKET_ALL_TIERS]: !bucketAllTiers }),
          size: "small",
        },
        "All tiers",
      ),

    // Outlines toggle
    createElement(
      ToggleButton,
      {
        variant: "ghost",
        title: "Toggle debug outlines",
        pressed: outlines,
        onClick: toggleOutlines,
        size: "small",
      },
      createElement(OutlineIcon),
    ),
  );
});
