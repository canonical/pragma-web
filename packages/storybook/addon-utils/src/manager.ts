import { createElement } from "react";
import { addons, types } from "storybook/manager-api";
import { ADDON_ID, TOOL_ID } from "./constants.js";
import { Tool } from "./lib/Tool.js";

// Register the addon
addons.register(ADDON_ID, (api) => {
  // Register a tool
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: "DS Utils",
    // Docs pages render stories too, and the scheme is the only light/dark
    // switch, so the tool shows in both views.
    match: ({ viewMode }) => !!viewMode?.match(/^(story|docs)$/),
    render: () => createElement(Tool, { api }),
  });
});
