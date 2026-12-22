import { isServer, nothing } from "lit";
import { live } from "lit/directives/live.js";

/**
 * A boolean property of a native control: `.checked=${flag(on)}`. The server
 * renders a false `.checked` as `checked="false"`, which checks the box
 * (@lit-labs/ssr 4.1.0, renderPropertyPart), so false is left out there. The
 * browser compares with the control itself, which the reader may have moved.
 */
const flag = (on: boolean): unknown => (isServer ? on || nothing : live(on));

export default flag;
