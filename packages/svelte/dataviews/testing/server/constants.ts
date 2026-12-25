/**
 * Where the pages compiled for a server are written, from the package root:
 * a folder no commit holds.
 */
export const SERVER_PAGES_FOLDER = ".build-cache/server-pages";

/**
 * The modules compiled for a server, each by the name of the function it
 * exports by default, and where its source is from the package root.
 */
export const SERVER_PAGES = {
  renderPage: "testing/scenarios/renderPage.ts",
  renderControlsPage: "testing/fixtures/renderControlsPage.ts",
  renderGoldenPage: "testing/fixtures/renderGoldenPage.ts",
  renderGuidePage: "testing/fixtures/renderGuidePage.ts",
  renderLongTablePage: "testing/fixtures/renderLongTablePage.ts",
  renderMachinesPage: "testing/fixtures/renderMachinesPage.ts",
  renderQueryPage: "testing/fixtures/renderQueryPage.ts",
  renderPrototypesPage: "testing/fixtures/renderPrototypesPage.ts",
} as const;
