---
name: infinite-canvas-recovery
description: "Review project memory, verify persistence and recover from interruptions."
---

# Infinite Canvas · Recovery

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Compare `node ic.mjs health`, `history`, `graph` and `changes 0`. For replay start at a known snapshot revision, apply events in order with Graph.receive and resnapshot on a gap. Preserve a copy of the complete closed studio directory before repair. Restart `npm start` with the original IC_HOME. Check the last committed revision, branches and asset availability. Run `npm test` on isolated storage. Never publish a data directory or force a reset.

See [the protocol](../../docs/API.md) for payloads and error handling.
