/**
 * Loads the built addon in this package's own Storybook, as a Storybook that installs it would.
 */
function previewAnnotations(entry = []) {
  return [...entry, require.resolve("../dist/esm/preview.js")];
}

function managerEntries(entry = []) {
  return [...entry, require.resolve("../dist/esm/manager.js")];
}

module.exports = {
  managerEntries,
  previewAnnotations,
};
