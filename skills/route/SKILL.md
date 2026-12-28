---
name: infinite-canvas-route
description: "Publish Waze-style task steps, progress and handoffs."
---

# Infinite Canvas · Route

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Use `node ic.mjs route '{"node":"sea","title":"Paint the coast","steps":["Read","Draw","Check"],"index":0}'`. Update the zero-based index as work progresses and set status to done, blocked or cancelled at the end. Use only public milestone text. `node ic.mjs route` shows recent history. `IC_WAYZ_MAP` and `IC_WAYZ_STOP` on the server optionally mirror each update to an existing Wayz stop. Do not close another agent’s stop.

See [the protocol](../../docs/API.md) for payloads and error handling.
