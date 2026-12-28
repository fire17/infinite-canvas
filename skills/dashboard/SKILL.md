---
name: infinite-canvas-dashboard
description: "Bind an application data feed to a chart, nested space or building."
---

# Infinite Canvas · Dashboard

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Choose a dedicated branch for the feed. Insert `node ic.mjs add harbor chart Load '{"w":380,"h":245,"value":{"data":[1,3,2,7],"unit":"jobs","simulate":false}}'`. Send bounded arrays of numbers via `set`, retaining your chart ID and version. Keep source credentials outside the graph. A building uses `{"value":{"floors":3,"rooms":4}}`. Add room spaces at window coordinates and further data under each room. Use M to inspect the map.

See [the protocol](../../docs/API.md) for payloads and error handling.
