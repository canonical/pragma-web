import { standInDialogs } from "@canonical/dataviews-core/testing";

standInDialogs();

// jsdom has constructable stylesheets but refuses Lit's: `<style>` instead.
Reflect.deleteProperty(CSSStyleSheet.prototype, "replace");

// jsdom lays nothing out: whatever is drawn at all counts as visible.
Element.prototype.checkVisibility = () => true;
