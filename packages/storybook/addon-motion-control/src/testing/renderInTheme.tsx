import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { convert, ThemeProvider, themes } from "storybook/theming/emotion";

/**
 * Renders what the manager shows, in the theme Storybook's own controls are drawn in.
 *
 * @param element - What to render.
 * @returns The render, whose `rerender` keeps the theme.
 */
export default function renderInTheme(element: ReactElement) {
  const theme = convert(themes.light);
  const rendered = render(
    <ThemeProvider theme={theme}>{element}</ThemeProvider>,
  );
  return {
    ...rendered,
    rerender: (next: ReactElement) =>
      rendered.rerender(<ThemeProvider theme={theme}>{next}</ThemeProvider>),
  };
}
