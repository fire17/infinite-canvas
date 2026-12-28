---
name: infinite-canvas-orchestrate
description: "Coordinate human and agent work on Infinite Canvas."
---

# Infinite Canvas · Orchestrate

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Start with `node ic.mjs health`, `node ic.mjs view` and `node ic.mjs graph`. Pick a distinct `IC_ACTOR` for each worker. Assign different parent IDs or independent properties. Announce each step with the route skill. Ask for a new view after navigation. Use one atomic batch for interdependent changes. On a conflict read the current record, reconcile and retry only the affected edits. Never assume your snapshot still describes a person’s view. Exercise the final path with `node ic.mjs see /tmp/review.jpg`.

See [the protocol](../../docs/API.md) for payloads and error handling.
