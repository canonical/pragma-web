/**
 * The demo authentication guard: route middleware whose `warm` redirects a
 * request for a protected page to the login. The server waits for `warm`
 * before rendering, so a hard request and an in-app navigation agree.
 *
 * NOT barrelled from `#lib/index.js` — that barrel carries the app's
 * COMPONENTS, and nothing here renders. Import from `#lib/authGuard`.
 */

export { withAuth } from "./authGuard.js";
