import { standInDialogs } from "@canonical/dataviews-core/testing";

standInDialogs();

// jsdom lays nothing out: whatever is drawn at all counts as visible.
Element.prototype.checkVisibility = () => true;
